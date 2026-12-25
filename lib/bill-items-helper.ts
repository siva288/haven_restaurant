import type { RowDataPacket } from "mysql2";
import type { PoolConnection } from "mysql2/promise";

export interface IncomingBillItem {
  menuItemId: number | null;
  categoryId: number | null;
  categoryName: string | null;
  itemName: string;
  unitAmount: number;
  quantity: number;
}

export interface ComputedBillItem extends IncomingBillItem {
  amount: number;
}

interface MenuCategoryLookupRow extends RowDataPacket {
  id: number;
  category_id: number | null;
  category_name: string | null;
}

export function parseOptionalId(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const num = Number(value);
  return Number.isInteger(num) && num > 0 ? num : null;
}

export function normalizeBillItems(rawItems: unknown): IncomingBillItem[] | null {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return null;
  }

  const normalized: IncomingBillItem[] = [];
  for (const raw of rawItems) {
    const itemName =
      typeof raw?.itemName === "string" ? raw.itemName.trim() : "";
    const unitAmount = Number(raw?.unitAmount);
    const quantity = Number(raw?.quantity);
    const menuItemId = parseOptionalId(raw?.menuItemId);
    const categoryId = parseOptionalId(raw?.categoryId);
    const categoryName =
      typeof raw?.categoryName === "string" && raw.categoryName.trim()
        ? raw.categoryName.trim().slice(0, 100)
        : null;

    if (
      !itemName ||
      itemName.length > 150 ||
      !Number.isFinite(unitAmount) ||
      unitAmount <= 0 ||
      !Number.isInteger(quantity) ||
      quantity <= 0
    ) {
      return null;
    }

    normalized.push({
      menuItemId,
      categoryId,
      categoryName,
      itemName,
      unitAmount: Number(unitAmount.toFixed(2)),
      quantity,
    });
  }

  return normalized;
}

interface NamedLookupRow extends RowDataPacket {
  name: string;
}

export async function resolveTableAndAttenderNames(
  connection: PoolConnection,
  tableId: number | null,
  attenderId: number | null
): Promise<{ tableName: string | null; attenderName: string | null }> {
  let tableName: string | null = null;
  let attenderName: string | null = null;

  if (tableId) {
    const [rows] = await connection.execute<NamedLookupRow[]>(
      `SELECT name FROM restaurant_tables WHERE id = ? LIMIT 1`,
      [tableId]
    );
    tableName = rows[0]?.name ?? null;
  }

  if (attenderId) {
    const [rows] = await connection.execute<NamedLookupRow[]>(
      `SELECT name FROM restaurant_attenders WHERE id = ? LIMIT 1`,
      [attenderId]
    );
    attenderName = rows[0]?.name ?? null;
  }

  return { tableName, attenderName };
}

export async function resolveBillItemsWithCategories(
  connection: PoolConnection,
  items: IncomingBillItem[]
): Promise<ComputedBillItem[]> {
  const menuIds = Array.from(
    new Set(
      items
        .map((item) => item.menuItemId)
        .filter((id): id is number => id !== null)
    )
  );

  const categoryMap = new Map<
    number,
    { categoryId: number | null; categoryName: string | null }
  >();

  if (menuIds.length > 0) {
    const placeholders = menuIds.map(() => "?").join(", ");
    const [rows] = await connection.execute<MenuCategoryLookupRow[]>(
      `SELECT mi.id, mi.category_id, mc.name AS category_name
       FROM menu_items mi
       LEFT JOIN menu_categories mc ON mc.id = mi.category_id
       WHERE mi.id IN (${placeholders})`,
      menuIds
    );

    for (const row of rows) {
      categoryMap.set(Number(row.id), {
        categoryId: row.category_id ? Number(row.category_id) : null,
        categoryName: row.category_name ?? null,
      });
    }
  }

  return items.map((item) => {
    const lookedUp = item.menuItemId
      ? categoryMap.get(item.menuItemId)
      : undefined;
    return {
      ...item,
      categoryId: lookedUp?.categoryId ?? item.categoryId,
      categoryName: lookedUp?.categoryName ?? item.categoryName,
      amount: Number((item.unitAmount * item.quantity).toFixed(2)),
    };
  });
}
