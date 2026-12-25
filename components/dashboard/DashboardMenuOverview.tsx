import type { RowDataPacket } from "mysql2";
import Link from "next/link";
import { connection } from "next/server";
import { getPool } from "@/lib/db";

interface MenuTotalsRow extends RowDataPacket {
  total_items: number;
  available_items: number;
}

interface CategoryCountRow extends RowDataPacket {
  id: number;
  name: string;
  item_count: number;
}

export async function DashboardMenuOverview() {
  await connection();
  const pool = getPool();

  const [[totalsRows], [categoryRows]] = await Promise.all([
    pool.execute<MenuTotalsRow[]>(
      `SELECT
         COUNT(*) AS total_items,
         COALESCE(SUM(CASE WHEN is_available = TRUE THEN 1 ELSE 0 END), 0) AS available_items
       FROM menu_items`
    ),
    pool.execute<CategoryCountRow[]>(
      `SELECT
         c.id,
         c.name,
         COUNT(m.id) AS item_count
       FROM menu_categories c
       LEFT JOIN menu_items m ON m.category_id = c.id
       WHERE c.is_active = TRUE
       GROUP BY c.id, c.name, c.sort_order
       ORDER BY c.sort_order ASC, c.name ASC`
    ),
  ]);

  const totalItems = Number(totalsRows[0]?.total_items ?? 0);
  const availableItems = Number(totalsRows[0]?.available_items ?? 0);
  const categories = categoryRows.map((row) => ({
    id: Number(row.id),
    name: row.name,
    itemCount: Number(row.item_count),
  }));

  return (
    <section
      aria-label="Menu overview"
      className="h-full w-full soft-extruded rounded-[32px] p-6 sm:p-7 flex flex-col justify-between"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-full soft-extruded flex items-center justify-center shrink-0">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-5 h-5 text-primary"
            >
              <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" />
              <path d="M7 2v20" />
              <path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7" />
            </svg>
          </div>
          <div>
            <p className="text-[11px] font-semibold tracking-[0.08em] uppercase text-on-surface-variant">
              Currently Total Menus
            </p>
            <p className="mt-0.5 font-mono tabular-nums text-[26px] leading-[32px] font-medium text-on-surface">
              {totalItems} {totalItems === 1 ? "Item" : "Items"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-[var(--secondary-container)] px-3.5 py-1 text-[12px] font-semibold text-[var(--on-secondary-container)] tabular-nums">
            {availableItems} Available
          </span>
          <span className="soft-extruded rounded-full px-3.5 py-1 text-[12px] font-semibold text-on-surface-variant tabular-nums">
            {categories.length}{" "}
            {categories.length === 1 ? "Category" : "Categories"}
          </span>
        </div>
      </div>

      {categories.length > 0 ? (
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-3">
          {categories.map((category) => (
            <div
              key={category.id}
              className="soft-recessed rounded-[18px] px-4 py-3"
            >
              <p className="text-[12px] font-medium leading-[16px] text-on-surface-variant truncate">
                {category.name}
              </p>
              <p className="mt-1 font-mono tabular-nums text-[20px] leading-[26px] font-semibold text-on-surface">
                {category.itemCount}
              </p>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-6 soft-recessed rounded-[18px] px-4 py-5 text-center">
          <p className="text-[14px] text-on-surface-variant">
            No menu categories yet.{" "}
            <Link
              href="/menu/add"
              className="font-semibold text-primary hover:underline"
            >
              Create your first category and dish
            </Link>
            .
          </p>
        </div>
      )}
    </section>
  );
}
