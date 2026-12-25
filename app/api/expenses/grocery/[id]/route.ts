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
        { error: "Invalid grocery expense ID." },
        { status: 400 }
      );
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

    const [result] = hasValidDate
      ? await pool.execute<ResultSetHeader>(
          `UPDATE grocery_expenses
           SET item_name = ?, amount = ?, created_at = ?
           WHERE id = ?`,
          [itemName, amount, `${dateParam} 12:00:00`, recordId]
        )
      : await pool.execute<ResultSetHeader>(
          `UPDATE grocery_expenses
           SET item_name = ?, amount = ?
           WHERE id = ?`,
          [itemName, amount, recordId]
        );

    if (result.affectedRows === 0) {
      return NextResponse.json(
        { error: "Grocery expense record not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      record: {
        id: recordId,
        itemName,
        amount,
      },
    });
  } catch (error) {
    console.error("Update grocery expense error:", error);
    return NextResponse.json(
      { error: "Unable to update grocery expense." },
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
        { error: "Invalid grocery expense ID." },
        { status: 400 }
      );
    }

    const pool = getPool();
    const [result] = await pool.execute<ResultSetHeader>(
      `DELETE FROM grocery_expenses WHERE id = ?`,
      [recordId]
    );

    if (result.affectedRows === 0) {
      return NextResponse.json(
        { error: "Grocery expense record not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ deletedId: recordId });
  } catch (error) {
    console.error("Delete grocery expense error:", error);
    return NextResponse.json(
      { error: "Unable to delete grocery expense." },
      { status: 500 }
    );
  }
}
