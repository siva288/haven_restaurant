import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentStaffUser } from "@/lib/auth";
import { getPool } from "@/lib/db";

interface CategoryRow extends RowDataPacket {
  id: number;
  name: string;
  slug: string;
  sort_order: number;
}

function toSlug(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

export async function GET() {
  try {
    const user = await getCurrentStaffUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const pool = getPool();
    const [rows] = await pool.execute<CategoryRow[]>(
      `SELECT id, name, slug, sort_order
       FROM menu_categories
       WHERE is_active = TRUE
       ORDER BY sort_order ASC, name ASC`
    );

    return NextResponse.json({
      categories: rows.map((r) => ({
        id: Number(r.id),
        name: r.name,
        slug: r.slug,
      })),
    });
  } catch (error) {
    console.error("Fetch categories error:", error);
    return NextResponse.json(
      { error: "Unable to load menu categories." },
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
    const name = typeof body?.name === "string" ? body.name.trim() : "";

    if (!name || name.length > 100) {
      return NextResponse.json(
        { error: "Category name must be between 1 and 100 characters." },
        { status: 400 }
      );
    }

    const slug = toSlug(name) || `category-${Date.now()}`;
    const pool = getPool();

    const [result] = await pool.execute<ResultSetHeader>(
      `INSERT INTO menu_categories (name, slug, created_by)
       VALUES (?, ?, ?)`,
      [name, slug, user.id]
    );

    return NextResponse.json(
      {
        category: {
          id: Number(result.insertId),
          name,
          slug,
        },
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    const code = (error as { code?: string })?.code;
    if (code === "ER_DUP_ENTRY") {
      return NextResponse.json(
        { error: "A menu category with this name already exists." },
        { status: 409 }
      );
    }
    console.error("Create category error:", error);
    return NextResponse.json(
      { error: "Unable to create menu category." },
      { status: 500 }
    );
  }
}
