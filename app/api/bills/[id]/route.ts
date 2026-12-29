import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, validateStoredSession } from "@/lib/auth";
import {
  normalizeBillItems,
  parseOptionalId,
  resolveBillItemsWithCategories,
  resolveTableAndAttenderNames,
} from "@/lib/bill-items-helper";
import { getPool } from "@/lib/db";

interface BillRow extends RowDataPacket {
  id: number;
  bill_code: string;
  table_id: number | null;
  table_name: string | null;
  attender_id: number | null;
  attender_name: string | null;
  total_items: number;
  total_amount: string | number;
  created_at: Date | string;
}

interface BillItemRow extends RowDataPacket {
  id: number;
  menu_item_id: number | null;
  category_id: number | null;
  category_name: string | null;
  item_name: string;
  unit_amount: string | number;
  quantity: number;
  amount: string | number;
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;

  try {
    const user = token ? await validateStoredSession(token) : null;
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { id } = await context.params;
    const billId = Number(id);
    if (!Number.isInteger(billId) || billId <= 0) {
      return NextResponse.json({ error: "Invalid bill ID." }, { status: 400 });
    }

    const pool = getPool();
    const [[billRows], [itemRows]] = await Promise.all([
      pool.execute<BillRow[]>(
        `SELECT b.id, b.bill_code, b.table_id, COALESCE(rt.name, b.table_name) AS table_name,
                b.attender_id, COALESCE(ra.name, b.attender_name) AS attender_name,
                b.total_items, b.total_amount, b.created_at
         FROM bills b
         LEFT JOIN restaurant_tables rt ON rt.id = b.table_id
         LEFT JOIN restaurant_attenders ra ON ra.id = b.attender_id
         WHERE b.id = ?
         LIMIT 1`,
        [billId]
      ),
      pool.execute<BillItemRow[]>(
        `SELECT id, menu_item_id, category_id, category_name, item_name, unit_amount, quantity, amount
         FROM bill_items
         WHERE bill_id = ?
         ORDER BY id ASC`,
        [billId]
      ),
    ]);

    const bill = billRows[0];
    if (!bill) {
      return NextResponse.json({ error: "Bill not found." }, { status: 404 });
    }

    return NextResponse.json({
      bill: {
        id: Number(bill.id),
        billCode: bill.bill_code,
        tableId: bill.table_id ? Number(bill.table_id) : null,
        tableName: bill.table_name ?? null,
        attenderId: bill.attender_id ? Number(bill.attender_id) : null,
        attenderName: bill.attender_name ?? null,
        totalItems: Number(bill.total_items),
        totalAmount: Number(bill.total_amount),
        createdAt:
          bill.created_at instanceof Date
            ? bill.created_at.toISOString()
            : String(bill.created_at),
        items: itemRows.map((row) => ({
          id: Number(row.id),
          menuItemId: row.menu_item_id ? Number(row.menu_item_id) : null,
          categoryId: row.category_id ? Number(row.category_id) : null,
          categoryName: row.category_name ?? null,
          itemName: row.item_name,
          unitAmount: Number(row.unit_amount),
          quantity: Number(row.quantity),
          amount: Number(row.amount),
        })),
      },
    });
  } catch (error) {
    console.error("Fetch bill detail error:", error);
    return NextResponse.json(
      { error: "Unable to load bill details." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;

  try {
    const user = token ? await validateStoredSession(token) : null;
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { id } = await context.params;
    const billId = Number(id);
    if (!Number.isInteger(billId) || billId <= 0) {
      return NextResponse.json({ error: "Invalid bill ID." }, { status: 400 });
    }

    const body = await request.json().catch(() => null);
    const items = normalizeBillItems(body?.items);
    if (!items) {
      return NextResponse.json(
        { error: "Please add at least one valid menu item to the bill." },
        { status: 400 }
      );
    }

    const tableId = parseOptionalId(body?.tableId);
    const attenderId = parseOptionalId(body?.attenderId);
    const preserveDeletedTable = body?.preserveDeletedTable === true;
    const preserveDeletedAttender = body?.preserveDeletedAttender === true;

    const pool = getPool();
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const [computedItems, resolvedNames, existingRows] = await Promise.all([
        resolveBillItemsWithCategories(connection, items),
        resolveTableAndAttenderNames(connection, tableId, attenderId),
        preserveDeletedTable || preserveDeletedAttender
          ? connection.execute<RowDataPacket[]>(
              `SELECT table_name, attender_name FROM bills WHERE id = ? LIMIT 1`,
              [billId]
            )
          : Promise.resolve(null),
      ]);

      const existingBill = existingRows?.[0]?.[0] as
        | { table_name?: string | null; attender_name?: string | null }
        | undefined;
      const tableName =
        tableId === null && preserveDeletedTable
          ? (existingBill?.table_name ?? null)
          : resolvedNames.tableName;
      const attenderName =
        attenderId === null && preserveDeletedAttender
          ? (existingBill?.attender_name ?? null)
          : resolvedNames.attenderName;
      const totalItems = computedItems.reduce((sum, i) => sum + i.quantity, 0);
      const totalAmount = Number(
        computedItems.reduce((sum, i) => sum + i.amount, 0).toFixed(2)
      );

      const [updateRes] = await connection.execute<ResultSetHeader>(
        `UPDATE bills
         SET table_id = ?, table_name = ?, attender_id = ?, attender_name = ?, total_items = ?, total_amount = ?
         WHERE id = ?`,
        [
          tableId,
          tableName,
          attenderId,
          attenderName,
          totalItems,
          totalAmount,
          billId,
        ]
      );

      if (updateRes.affectedRows === 0) {
        await connection.rollback();
        return NextResponse.json({ error: "Bill not found." }, { status: 404 });
      }

      await connection.execute(`DELETE FROM bill_items WHERE bill_id = ?`, [
        billId,
      ]);

      for (const item of computedItems) {
        await connection.execute(
          `INSERT INTO bill_items (bill_id, menu_item_id, category_id, category_name, item_name, unit_amount, quantity, amount)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            billId,
            item.menuItemId,
            item.categoryId,
            item.categoryName,
            item.itemName,
            item.unitAmount,
            item.quantity,
            item.amount,
          ]
        );
      }

      await connection.commit();

      revalidatePath(`/billing/${billId}`);
      revalidatePath("/billing/new");
      revalidatePath("/billing");
      revalidatePath("/");

      return NextResponse.json({
        bill: {
          id: billId,
          tableId,
          tableName,
          attenderId,
          attenderName,
          totalItems,
          totalAmount,
          items: computedItems,
        },
      });
    } catch (txError) {
      await connection.rollback();
      throw txError;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error("Update bill error:", error);
    return NextResponse.json(
      { error: "Unable to update bill right now." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;

  try {
    const user = token ? await validateStoredSession(token) : null;
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { id } = await context.params;
    const billId = Number(id);
    if (!Number.isInteger(billId) || billId <= 0) {
      return NextResponse.json({ error: "Invalid bill ID." }, { status: 400 });
    }

    const pool = getPool();
    const [result] = await pool.execute<ResultSetHeader>(
      `DELETE FROM bills WHERE id = ?`,
      [billId]
    );

    if (result.affectedRows === 0) {
      return NextResponse.json({ error: "Bill not found." }, { status: 404 });
    }

    return NextResponse.json({ deletedId: billId });
  } catch (error) {
    console.error("Delete bill error:", error);
    return NextResponse.json(
      { error: "Unable to delete bill right now." },
      { status: 500 }
    );
  }
}
