import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import type { RowDataPacket } from "mysql2";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { getPool } from "./db";

export const SESSION_COOKIE_NAME = "haven_session";
const SESSION_DURATION_DAYS = 7;

export interface StaffUser {
  id: number;
  email: string;
  fullName: string;
  role: "manager" | "host" | "kitchen";
}

interface StaffUserRow extends RowDataPacket {
  id: number;
  email: string;
  password_hash: string;
  full_name: string;
  role: "manager" | "host" | "kitchen";
  is_active: number | boolean;
}

interface StaffSessionRow extends RowDataPacket {
  id: number;
  user_id: number;
  email: string;
  full_name: string;
  role: "manager" | "host" | "kitchen";
}

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET environment variable is not set.");
  }
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(
  password: string,
  passwordHash: string
): Promise<boolean> {
  return bcrypt.compare(password, passwordHash);
}

export async function findActiveStaffByEmail(
  email: string
): Promise<(StaffUser & { passwordHash: string }) | null> {
  const pool = getPool();
  const [rows] = await pool.execute<StaffUserRow[]>(
    `SELECT id, email, password_hash, full_name, role, is_active
     FROM staff_users
     WHERE email = ? AND is_active = TRUE
     LIMIT 1`,
    [email.trim().toLowerCase()]
  );

  const row = rows[0];
  if (!row) return null;

  return {
    id: Number(row.id),
    email: row.email,
    passwordHash: row.password_hash,
    fullName: row.full_name,
    role: row.role,
  };
}

export async function createStaffSession(
  user: StaffUser,
  metadata?: { userAgent?: string | null; ipAddress?: string | null }
): Promise<{ token: string; expiresAt: Date }> {
  const expiresAt = new Date(
    Date.now() + SESSION_DURATION_DAYS * 24 * 60 * 60 * 1000
  );

  const token = await new SignJWT({
    sub: String(user.id),
    email: user.email,
    role: user.role,
    name: user.fullName,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_DAYS}d`)
    .sign(getJwtSecret());

  const pool = getPool();
  await pool.execute(
    `INSERT INTO staff_sessions (user_id, token, expires_at, user_agent, ip_address)
     VALUES (?, ?, ?, ?, ?)`,
    [
      user.id,
      token,
      expiresAt,
      metadata?.userAgent?.slice(0, 255) ?? null,
      metadata?.ipAddress?.slice(0, 45) ?? null,
    ]
  );

  return { token, expiresAt };
}

export async function validateStoredSession(
  token: string
): Promise<StaffUser | null> {
  try {
    await jwtVerify(token, getJwtSecret());
  } catch {
    return null;
  }

  const pool = getPool();
  const [rows] = await pool.execute<StaffSessionRow[]>(
    `SELECT s.id, s.user_id, u.email, u.full_name, u.role
     FROM staff_sessions s
     INNER JOIN staff_users u ON u.id = s.user_id
     WHERE s.token = ?
       AND s.revoked_at IS NULL
       AND s.expires_at > NOW()
       AND u.is_active = TRUE
     LIMIT 1`,
    [token]
  );

  const row = rows[0];
  if (!row) return null;

  return {
    id: Number(row.user_id),
    email: row.email,
    fullName: row.full_name,
    role: row.role,
  };
}

export async function getCurrentStaffUser(): Promise<StaffUser | null> {
  await connection();
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return validateStoredSession(token);
}

export async function revokeStaffSession(token: string): Promise<void> {
  const pool = getPool();
  await pool.execute(
    `UPDATE staff_sessions
     SET revoked_at = NOW()
     WHERE token = ? AND revoked_at IS NULL`,
    [token]
  );
}
