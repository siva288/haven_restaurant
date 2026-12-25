import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentStaffUser } from "@/lib/auth";
import { getPool } from "@/lib/db";

interface GroceryExpenseRow extends RowDataPacket {
  id: number;
  item_name: string;
  amount: string | number;
  created_at: Date | string;
}

function isValidDateParam(value: string | null): value is string {
  return Boolean(value && /^\d{4}-\d{2}-\d{2}$/.test(value));
}

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentStaffUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const search = (searchParams.get("search") ?? "").trim();
    const mode = searchParams.get("mode") ?? "range";
    const fromParam = searchParams.get("from");
    const toParam = searchParams.get("to");

    const now = new Date();
    const defaultFrom = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
    const defaultTo = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

    const from = isValidDateParam(fromParam) ? fromParam : defaultFrom;
    const to = isValidDateParam(toParam) ? toParam : defaultTo;

    const pool = getPool();
    const params: string[] = [];
    const conditions: string[] = [];

    if (mode !== "all") {
      conditions.push("DATE(created_at) BETWEEN ? AND ?");
      params.push(from, to);
    }

    if (search) {
      conditions.push("item_name LIKE ?");
      params.push(`%${search}%`);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const [rows] = await pool.execute<GroceryExpenseRow[]>(
      `SELECT id, item_name, amount, created_at
       FROM grocery_expenses
       ${whereClause}
       ORDER BY created_at DESC, id DESC`,
      params
    );

    const records = rows.map((row) => ({
      id: Number(row.id),
      itemName: row.item_name,
      amount: Number(row.amount),
      createdAt:
        row.created_at instanceof Date
          ? row.created_at.toISOString()
          : String(row.created_at),
    }));

    const totalAmount = records.reduce((sum, r) => sum + r.amount, 0);

    return NextResponse.json({
      records,
      totalAmount,
      totalItemCount: records.length,
    });
  } catch (error) {
    console.error("Fetch grocery expenses error:", error);
    return NextResponse.json(
      { error: "Unable to load grocery expenses." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentStaffUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const itemName =
      typeof body?.itemName === "string" ? body.itemName.trim() : "";
    const amountInput = Number(body?.amount);
    const dateParam = typeof body?.date === "string" ? body.date.trim() : "";
    const hasValidDate = /^\d{4}-\d{2}-\d{2}$/.test(dateParam);

    if (!itemName || itemName.length > 150) {
      return NextResponse.json(
        { error: "Grocery name must be between 1 and 150 characters." },
        { status: 400 }
      );
    }

    if (!Number.isFinite(amountInput) || amountInput < 0.01) {
      return NextResponse.json(
        { error: "Please enter a valid amount of at least ₹0.01." },
        { status: 400 }
      );
    }

    if (amountInput > 99999999) {
      return NextResponse.json(
        { error: "Amount cannot exceed ₹9,99,99,999.00." },
        { status: 400 }
      );
    }

    const amount = Number(amountInput.toFixed(2));
    const pool = getPool();
    const createdAtValue = hasValidDate ? `${dateParam} 12:00:00` : null;

    const [result] = createdAtValue
      ? await pool.execute<ResultSetHeader>(
          `INSERT INTO grocery_expenses (item_name, amount, created_by, created_at)
           VALUES (?, ?, ?, ?)`,
          [itemName, amount, user.id, createdAtValue]
        )
      : await pool.execute<ResultSetHeader>(
          `INSERT INTO grocery_expenses (item_name, amount, created_by)
           VALUES (?, ?, ?)`,
          [itemName, amount, user.id]
        );

    return NextResponse.json(
      {
        record: {
          id: Number(result.insertId),
          itemName,
          amount,
          createdAt: createdAtValue ?? new Date().toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create grocery expense error:", error);
    return NextResponse.json(
      { error: "Unable to save grocery expense right now." },
      { status: 500 }
    );
  }
}
