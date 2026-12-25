import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentStaffUser } from "@/lib/auth";
import { getPool } from "@/lib/db";

interface CategoryCheckRow extends RowDataPacket {
  id: number;
  name: string;
}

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
    const itemId = Number(id);
    if (!Number.isInteger(itemId) || itemId <= 0) {
      return NextResponse.json(
        { error: "Invalid menu item ID." },
        { status: 400 }
      );
    }

    const body = await request.json().catch(() => null);
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const categoryId = Number(body?.categoryId);
    const priceInput = Number(body?.price);
    const description =
      typeof body?.description === "string" ? body.description.trim() : "";
    const isAvailable =
      typeof body?.isAvailable === "boolean" ? body.isAvailable : true;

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
      `SELECT id, name FROM menu_categories WHERE id = ? AND is_active = TRUE LIMIT 1`,
      [categoryId]
    );
    if (categories.length === 0) {
      return NextResponse.json(
        { error: "Selected menu category does not exist." },
        { status: 404 }
      );
    }

    const [result] = await pool.execute<ResultSetHeader>(
      `UPDATE menu_items
       SET category_id = ?, name = ?, price_cents = ?, description = ?, is_available = ?
       WHERE id = ?`,
      [categoryId, name, priceCents, description || null, isAvailable, itemId]
    );

    if (result.affectedRows === 0) {
      return NextResponse.json(
        { error: "Menu item not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      item: {
        id: itemId,
        categoryId,
        categoryName: categories[0].name,
        name,
        priceCents,
        description: description || null,
        isAvailable,
      },
    });
  } catch (error) {
    console.error("Update menu item error:", error);
    return NextResponse.json(
      { error: "Unable to update menu item." },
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
    const itemId = Number(id);
    if (!Number.isInteger(itemId) || itemId <= 0) {
      return NextResponse.json(
        { error: "Invalid menu item ID." },
        { status: 400 }
      );
    }

    const pool = getPool();
    const [result] = await pool.execute<ResultSetHeader>(
      `DELETE FROM menu_items WHERE id = ?`,
      [itemId]
    );

    if (result.affectedRows === 0) {
      return NextResponse.json(
        { error: "Menu item not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ deletedId: itemId });
  } catch (error) {
    console.error("Delete menu item error:", error);
    return NextResponse.json(
      { error: "Unable to delete menu item." },
      { status: 500 }
    );
  }
}
