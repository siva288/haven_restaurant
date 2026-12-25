import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, validateStoredSession } from "@/lib/auth";
import {
  normalizeBillItems,
  parseOptionalId,
  resolveBillItemsWithCategories,
  resolveTableAndAttenderNames,
} from "@/lib/bill-items-helper";
import { getPool } from "@/lib/db";

interface BillSummaryRow extends RowDataPacket {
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

function isValidDateParam(value: string | null): value is string {
  return Boolean(value && /^\d{4}-\d{2}-\d{2}$/.test(value));
}

export async function GET(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;

  try {
    const user = token ? await validateStoredSession(token) : null;
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const search = (searchParams.get("search") ?? "").trim();
    const fromParam = searchParams.get("from");
    const toParam = searchParams.get("to");
    const tableId = parseOptionalId(searchParams.get("tableId"));
    const attenderId = parseOptionalId(searchParams.get("attenderId"));

    const pool = getPool();
    const params: Array<string | number> = [];
    const conditions: string[] = [];

    if (isValidDateParam(fromParam) && isValidDateParam(toParam)) {
      conditions.push("DATE(b.created_at) BETWEEN ? AND ?");
      params.push(fromParam, toParam);
    }
    if (search) {
      conditions.push(
        "(b.bill_code LIKE ? OR EXISTS (SELECT 1 FROM bill_items bi WHERE bi.bill_id = b.id AND bi.item_name LIKE ?))"
      );
      params.push(`%${search}%`, `%${search}%`);
    }
    if (tableId) {
      conditions.push("b.table_id = ?");
      params.push(tableId);
    }
    if (attenderId) {
      conditions.push("b.attender_id = ?");
      params.push(attenderId);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const [rows] = await pool.execute<BillSummaryRow[]>(
      `SELECT b.id, b.bill_code, b.table_id, COALESCE(rt.name, b.table_name) AS table_name,
              b.attender_id, COALESCE(ra.name, b.attender_name) AS attender_name,
              b.total_items, b.total_amount, b.created_at
       FROM bills b
       LEFT JOIN restaurant_tables rt ON rt.id = b.table_id
       LEFT JOIN restaurant_attenders ra ON ra.id = b.attender_id
       ${whereClause}
       ORDER BY b.created_at DESC, b.id DESC`,
      params
    );

    return NextResponse.json({
      bills: rows.map((row) => ({
        id: Number(row.id),
        billCode: row.bill_code,
        tableId: row.table_id ? Number(row.table_id) : null,
        tableName: row.table_name ?? null,
        attenderId: row.attender_id ? Number(row.attender_id) : null,
        attenderName: row.attender_name ?? null,
        totalItems: Number(row.total_items),
        totalAmount: Number(row.total_amount),
        createdAt:
          row.created_at instanceof Date
            ? row.created_at.toISOString()
            : String(row.created_at),
      })),
    });
  } catch (error) {
    console.error("Fetch bills error:", error);
    return NextResponse.json(
      { error: "Unable to load bills." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;

  try {
    const user = token ? await validateStoredSession(token) : null;
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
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

    const pool = getPool();
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const [computedItems, { tableName, attenderName }] = await Promise.all([
        resolveBillItemsWithCategories(connection, items),
        resolveTableAndAttenderNames(connection, tableId, attenderId),
      ]);
      const totalItems = computedItems.reduce((sum, i) => sum + i.quantity, 0);
      const totalAmount = Number(
        computedItems.reduce((sum, i) => sum + i.amount, 0).toFixed(2)
      );

      const tempCode = `BILL-TMP-${Date.now()}`;
      const [billResult] = await connection.execute<ResultSetHeader>(
        `INSERT INTO bills (bill_code, table_id, table_name, attender_id, attender_name, total_items, total_amount, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          tempCode,
          tableId,
          tableName,
          attenderId,
          attenderName,
          totalItems,
          totalAmount,
          user.id,
        ]
      );

      const billId = Number(billResult.insertId);
      const billCode = `BILL-${billId}`;

      await connection.execute(
        `UPDATE bills SET bill_code = ? WHERE id = ?`,
        [billCode, billId]
      );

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

      return NextResponse.json(
        {
          bill: {
            id: billId,
            billCode,
            tableId,
            tableName,
            attenderId,
            attenderName,
            totalItems,
            totalAmount,
            createdAt: new Date().toISOString(),
            items: computedItems,
          },
        },
        { status: 201 }
      );
    } catch (txError) {
      await connection.rollback();
      throw txError;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error("Create bill error:", error);
    return NextResponse.json(
      { error: "Unable to create bill right now." },
      { status: 500 }
    );
  }
}
