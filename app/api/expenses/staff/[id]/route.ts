import type { ResultSetHeader } from "mysql2";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentStaffUser } from "@/lib/auth";
import { getPool } from "@/lib/db";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentStaffUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { id } = await context.params;
    const recordId = Number(id);
    if (!Number.isInteger(recordId) || recordId <= 0) {
      return NextResponse.json(
        { error: "Invalid staff salary ID." },
        { status: 400 }
      );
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

    const [result] = hasValidDate
      ? await pool.execute<ResultSetHeader>(
          `UPDATE staff_salaries
           SET staff_name = ?, salary = ?, created_at = ?
           WHERE id = ?`,
          [staffName, salary, `${dateParam} 12:00:00`, recordId]
        )
      : await pool.execute<ResultSetHeader>(
          `UPDATE staff_salaries
           SET staff_name = ?, salary = ?
           WHERE id = ?`,
          [staffName, salary, recordId]
        );

    if (result.affectedRows === 0) {
      return NextResponse.json(
        { error: "Staff salary record not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      record: {
        id: recordId,
        staffName,
        salary,
      },
    });
  } catch (error) {
    console.error("Update staff salary error:", error);
    return NextResponse.json(
      { error: "Unable to update staff salary." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentStaffUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { id } = await context.params;
    const recordId = Number(id);
    if (!Number.isInteger(recordId) || recordId <= 0) {
      return NextResponse.json(
        { error: "Invalid staff salary ID." },
        { status: 400 }
      );
    }

    const pool = getPool();
    const [result] = await pool.execute<ResultSetHeader>(
      `DELETE FROM staff_salaries WHERE id = ?`,
      [recordId]
    );

    if (result.affectedRows === 0) {
      return NextResponse.json(
        { error: "Staff salary record not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ deletedId: recordId });
  } catch (error) {
    console.error("Delete staff salary error:", error);
    return NextResponse.json(
      { error: "Unable to delete staff salary." },
      { status: 500 }
    );
  }
}
