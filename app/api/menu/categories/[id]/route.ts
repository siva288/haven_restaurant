import type { ResultSetHeader } from "mysql2";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentStaffUser } from "@/lib/auth";
import { getPool } from "@/lib/db";

function toSlug(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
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
    const categoryId = Number(id);
    if (!Number.isInteger(categoryId) || categoryId <= 0) {
      return NextResponse.json(
        { error: "Invalid category ID." },
        { status: 400 }
      );
    }

    const body = await request.json().catch(() => null);
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    if (!name || name.length > 100) {
      return NextResponse.json(
        { error: "Category name must be between 1 and 100 characters." },
        { status: 400 }
      );
    }

    const slug = toSlug(name) || `category-${categoryId}`;
    const pool = getPool();

    const [result] = await pool.execute<ResultSetHeader>(
      `UPDATE menu_categories
       SET name = ?, slug = ?
       WHERE id = ? AND is_active = TRUE`,
      [name, slug, categoryId]
    );

    if (result.affectedRows === 0) {
      return NextResponse.json(
        { error: "Menu category not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      category: {
        id: categoryId,
        name,
        slug,
      },
    });
  } catch (error: unknown) {
    const code = (error as { code?: string })?.code;
    if (code === "ER_DUP_ENTRY") {
      return NextResponse.json(
        { error: "A menu category with this name already exists." },
        { status: 409 }
      );
    }
    console.error("Update category error:", error);
    return NextResponse.json(
      { error: "Unable to update menu category." },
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
    const categoryId = Number(id);
    if (!Number.isInteger(categoryId) || categoryId <= 0) {
      return NextResponse.json(
        { error: "Invalid category ID." },
        { status: 400 }
      );
    }

    const pool = getPool();
    const [result] = await pool.execute<ResultSetHeader>(
      `DELETE FROM menu_categories WHERE id = ?`,
      [categoryId]
    );

    if (result.affectedRows === 0) {
      return NextResponse.json(
        { error: "Menu category not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ deletedId: categoryId });
  } catch (error: unknown) {
    const code = (error as { code?: string })?.code;
    if (code === "ER_ROW_IS_REFERENCED_2" || code === "ER_ROW_IS_REFERENCED") {
      return NextResponse.json(
        {
          error:
            "Cannot delete this category because menu items are assigned to it.",
        },
        { status: 409 }
      );
    }
    console.error("Delete category error:", error);
    return NextResponse.json(
      { error: "Unable to delete menu category." },
      { status: 500 }
    );
  }
}
