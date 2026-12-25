import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentStaffUser } from "@/lib/auth";
import { getPool } from "@/lib/db";

interface StaffSalaryRow extends RowDataPacket {
  id: number;
  staff_name: string;
  salary: string | number;
  created_at: Date | string;
}

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentStaffUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const search = (searchParams.get("search") ?? "").trim();
    const mode = searchParams.get("mode") ?? "month";
    const fromParam = searchParams.get("from");
    const toParam = searchParams.get("to");
    const now = new Date();
    const monthParam = Number(searchParams.get("month") ?? now.getMonth() + 1);
    const yearParam = Number(searchParams.get("year") ?? now.getFullYear());

    const month =
      Number.isInteger(monthParam) && monthParam >= 1 && monthParam <= 12
        ? monthParam
        : now.getMonth() + 1;
    const year =
      Number.isInteger(yearParam) && yearParam >= 2000 && yearParam <= 2100
        ? yearParam
        : now.getFullYear();

    const pool = getPool();
    const params: (string | number)[] = [];
    const conditions: string[] = [];

    if (mode === "range") {
      const defaultFrom = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
      const defaultTo = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
      const from =
        fromParam && /^\d{4}-\d{2}-\d{2}$/.test(fromParam)
          ? fromParam
          : defaultFrom;
      const to =
        toParam && /^\d{4}-\d{2}-\d{2}$/.test(toParam) ? toParam : defaultTo;
      conditions.push("DATE(created_at) BETWEEN ? AND ?");
      params.push(from, to);
    } else if (mode !== "all") {
      conditions.push("MONTH(created_at) = ? AND YEAR(created_at) = ?");
      params.push(month, year);
    }

    if (search) {
      conditions.push("staff_name LIKE ?");
      params.push(`%${search}%`);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const [rows] = await pool.execute<StaffSalaryRow[]>(
      `SELECT id, staff_name, salary, created_at
       FROM staff_salaries
       ${whereClause}
       ORDER BY created_at DESC, id DESC`,
      params
    );

    const records = rows.map((row) => ({
      id: Number(row.id),
      staffName: row.staff_name,
      salary: Number(row.salary),
      createdAt:
        row.created_at instanceof Date
          ? row.created_at.toISOString()
          : String(row.created_at),
    }));

    const totalSalary = records.reduce((sum, r) => sum + r.salary, 0);

    return NextResponse.json({
      records,
      totalSalary,
      staffCount: records.length,
    });
  } catch (error) {
    console.error("Fetch staff salaries error:", error);
    return NextResponse.json(
      { error: "Unable to load staff salaries." },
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
    const staffName =
      typeof body?.staffName === "string" ? body.staffName.trim() : "";
    const salaryInput = Number(body?.salary);
    const dateParam = typeof body?.date === "string" ? body.date.trim() : "";
    const hasValidDate = /^\d{4}-\d{2}-\d{2}$/.test(dateParam);

    if (!staffName || staffName.length > 150) {
      return NextResponse.json(
        { error: "Staff name must be between 1 and 150 characters." },
        { status: 400 }
      );
    }

    if (!Number.isFinite(salaryInput) || salaryInput < 0.01) {
      return NextResponse.json(
        { error: "Please enter a valid salary of at least ₹0.01." },
        { status: 400 }
      );
    }

    if (salaryInput > 99999999) {
      return NextResponse.json(
        { error: "Salary cannot exceed ₹9,99,99,999.00." },
        { status: 400 }
      );
    }

    const salary = Number(salaryInput.toFixed(2));
    const pool = getPool();
    const createdAtValue = hasValidDate ? `${dateParam} 12:00:00` : null;

    const [result] = createdAtValue
      ? await pool.execute<ResultSetHeader>(
          `INSERT INTO staff_salaries (staff_name, salary, created_by, created_at)
           VALUES (?, ?, ?, ?)`,
          [staffName, salary, user.id, createdAtValue]
        )
      : await pool.execute<ResultSetHeader>(
          `INSERT INTO staff_salaries (staff_name, salary, created_by)
           VALUES (?, ?, ?)`,
          [staffName, salary, user.id]
        );

    return NextResponse.json(
      {
        record: {
          id: Number(result.insertId),
          staffName,
          salary,
          createdAt: createdAtValue ?? new Date().toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create staff salary error:", error);
    return NextResponse.json(
      { error: "Unable to save staff salary right now." },
      { status: 500 }
    );
  }
}
