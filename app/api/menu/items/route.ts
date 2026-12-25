import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentStaffUser } from "@/lib/auth";
import { getPool } from "@/lib/db";

interface CategoryCheckRow extends RowDataPacket {
  id: number;
}

interface MenuItemRow extends RowDataPacket {
  id: number;
  category_id: number;
  category_name: string;
  name: string;
  price_cents: number;
  description: string | null;
  is_available: number | boolean;
}

export async function GET() {
  try {
    const user = await getCurrentStaffUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const pool = getPool();
    const [rows] = await pool.execute<MenuItemRow[]>(
      `SELECT
         m.id,
         m.category_id,
         c.name AS category_name,
         m.name,
         m.price_cents,
         m.description,
         m.is_available
       FROM menu_items m
       INNER JOIN menu_categories c ON c.id = m.category_id
       ORDER BY m.created_at DESC, m.id DESC`
    );

    return NextResponse.json({
      items: rows.map((row) => ({
        id: Number(row.id),
        categoryId: Number(row.category_id),
        categoryName: row.category_name,
        name: row.name,
        priceCents: Number(row.price_cents),
        description: row.description,
        isAvailable: Boolean(row.is_available),
      })),
    });
  } catch (error) {
    console.error("Fetch menu items error:", error);
    return NextResponse.json(
      { error: "Unable to load menu items." },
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
    const categoryId = Number(body?.categoryId);
    const priceInput = Number(body?.price);
    const description =
      typeof body?.description === "string" ? body.description.trim() : "";

    if (!name || name.length > 150) {
      return NextResponse.json(
        { error: "Dish name must be between 1 and 150 characters." },
        { status: 400 }
      );
    }

    if (!Number.isInteger(categoryId) || categoryId <= 0) {
      return NextResponse.json(
        { error: "Please select a valid menu category." },
        { status: 400 }
      );
    }

    if (!Number.isFinite(priceInput) || priceInput < 0.01) {
      return NextResponse.json(
        { error: "Please enter a valid price of at least ₹0.01." },
        { status: 400 }
      );
    }

    if (priceInput > 999999) {
      return NextResponse.json(
        { error: "Price cannot exceed ₹9,99,999.00." },
        { status: 400 }
      );
    }

    const priceCents = Math.round(priceInput * 100);
    if (priceCents < 1) {
      return NextResponse.json(
        { error: "Please enter a valid price of at least ₹0.01." },
        { status: 400 }
      );
    }
    const pool = getPool();

    const [categories] = await pool.execute<CategoryCheckRow[]>(
      `SELECT id FROM menu_categories WHERE id = ? AND is_active = TRUE LIMIT 1`,
      [categoryId]
    );
    if (categories.length === 0) {
      return NextResponse.json(
        { error: "Selected menu category does not exist." },
        { status: 404 }
      );
    }

    const [result] = await pool.execute<ResultSetHeader>(
      `INSERT INTO menu_items (category_id, name, price_cents, description, created_by)
       VALUES (?, ?, ?, ?, ?)`,
      [categoryId, name, priceCents, description || null, user.id]
    );

    return NextResponse.json(
      {
        item: {
          id: Number(result.insertId),
          categoryId,
          name,
          priceCents,
          description: description || null,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create menu item error:", error);
    return NextResponse.json(
      { error: "Unable to publish menu item right now." },
      { status: 500 }
    );
  }
}
