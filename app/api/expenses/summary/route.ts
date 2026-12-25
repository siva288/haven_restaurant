import type { RowDataPacket } from "mysql2";
import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, validateStoredSession } from "@/lib/auth";
import { getPool } from "@/lib/db";

interface StaffSummaryRow extends RowDataPacket {
  total_salary: string | number;
  staff_count: number;
}

interface GrocerySummaryRow extends RowDataPacket {
  total_items: number;
  total_amount: string | number;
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
    const mode = searchParams.get("mode") ?? "range";
    const fromParam = searchParams.get("from");
    const toParam = searchParams.get("to");

    const now = new Date();
    const defaultFrom = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
    const defaultTo = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

    const from = isValidDateParam(fromParam) ? fromParam : defaultFrom;
    const to = isValidDateParam(toParam) ? toParam : defaultTo;

    const pool = getPool();
    const whereClause =
      mode === "all" ? "" : "WHERE DATE(created_at) BETWEEN ? AND ?";
    const queryParams = mode === "all" ? [] : [from, to];

    const [[staffRows], [groceryRows]] = await Promise.all([
      pool.execute<StaffSummaryRow[]>(
        `SELECT
           COALESCE(SUM(salary), 0) AS total_salary,
           COUNT(*) AS staff_count
         FROM staff_salaries
         ${whereClause}`,
        queryParams
      ),
      pool.execute<GrocerySummaryRow[]>(
        `SELECT
           COUNT(*) AS total_items,
           COALESCE(SUM(amount), 0) AS total_amount
         FROM grocery_expenses
         ${whereClause}`,
        queryParams
      ),
    ]);

    return NextResponse.json({
      from,
      to,
      summary: {
        totalStaffSalary: Number(staffRows[0]?.total_salary ?? 0),
        staffCount: Number(staffRows[0]?.staff_count ?? 0),
        totalGroceryItems: Number(groceryRows[0]?.total_items ?? 0),
        totalGroceryAmount: Number(groceryRows[0]?.total_amount ?? 0),
      },
    });
  } catch (error) {
    console.error("Fetch expense summary error:", error);
    return NextResponse.json(
      { error: "Unable to load expense summary." },
      { status: 500 }
    );
  }
}
