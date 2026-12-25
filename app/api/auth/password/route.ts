import type { RowDataPacket } from "mysql2";
import { NextRequest, NextResponse } from "next/server";
import {
  getCurrentStaffUser,
  hashPassword,
  verifyPassword,
} from "@/lib/auth";
import { getPool } from "@/lib/db";

interface PasswordRow extends RowDataPacket {
  password_hash: string;
}

export async function PATCH(request: NextRequest) {
  try {
    const user = await getCurrentStaffUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const currentPassword =
      typeof body?.currentPassword === "string" ? body.currentPassword : "";
    const newPassword =
      typeof body?.newPassword === "string" ? body.newPassword : "";
    const confirmPassword =
      typeof body?.confirmPassword === "string" ? body.confirmPassword : "";

    if (!currentPassword || !newPassword || !confirmPassword) {
      return NextResponse.json(
        { error: "All password fields are required." },
        { status: 400 }
      );
    }

    if (newPassword.length < 8) {
      return NextResponse.json(
        { error: "New password must be at least 8 characters." },
        { status: 400 }
      );
    }

    if (newPassword !== confirmPassword) {
      return NextResponse.json(
        { error: "New password and confirmation do not match." },
        { status: 400 }
      );
    }

    const pool = getPool();
    const [rows] = await pool.execute<PasswordRow[]>(
      `SELECT password_hash FROM staff_users WHERE id = ? LIMIT 1`,
      [user.id]
    );

    const row = rows[0];
    if (!row) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const valid = await verifyPassword(currentPassword, row.password_hash);
    if (!valid) {
      return NextResponse.json(
        { error: "Current password is incorrect." },
        { status: 401 }
      );
    }

    const newHash = await hashPassword(newPassword);
    await pool.execute(
      `UPDATE staff_users SET password_hash = ? WHERE id = ?`,
      [newHash, user.id]
    );

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Update password error:", error);
    return NextResponse.json(
      { error: "Unable to update password right now." },
      { status: 500 }
    );
  }
}
