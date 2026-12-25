import type { Metadata } from "next";
import type { RowDataPacket } from "mysql2";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { BillEditorClient } from "@/components/billing/BillEditorClient";
import type { BillDetail, BillOption } from "@/components/billing/types";
import { getPool } from "@/lib/db";
import { getFullRestaurantSettings, getRestaurantProfile } from "@/lib/settings";

interface BillRow extends RowDataPacket {
  id: number;
  bill_code: string;
  table_id: number | null;
  table_name: string | null;
  attender_id: number | null;
  attender_name: string | null;
  total_items: number;
  total_amount: string | number;
  created_at: Date | string;
}

interface ExistingBillRow extends RowDataPacket {
  id: number;
  bill_code: string;
  total_amount: string | number;
}

interface BillItemRow extends RowDataPacket {
  id: number;
  menu_item_id: number | null;
  category_id: number | null;
  category_name: string | null;
  item_name: string;
  unit_amount: string | number;
  quantity: number;
  amount: string | number;
}

export async function generateMetadata(): Promise<Metadata> {
  const profile = await getRestaurantProfile();
  return { title: profile.restaurantName };
}

async function EditBillContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const billId = Number(id);
  if (!Number.isInteger(billId) || billId <= 0) {
    notFound();
  }

  const pool = getPool();
  const [[billRows], [itemRows], [allBillRows], restaurant] = await Promise.all([
    pool.execute<BillRow[]>(
      `SELECT b.id, b.bill_code, b.table_id, COALESCE(rt.name, b.table_name) AS table_name,
              b.attender_id, COALESCE(ra.name, b.attender_name) AS attender_name,
              b.total_items, b.total_amount, b.created_at
       FROM bills b
       LEFT JOIN restaurant_tables rt ON rt.id = b.table_id
       LEFT JOIN restaurant_attenders ra ON ra.id = b.attender_id
       WHERE b.id = ?
       LIMIT 1`,
      [billId]
    ),
    pool.execute<BillItemRow[]>(
      `SELECT id, menu_item_id, category_id, category_name, item_name, unit_amount, quantity, amount
       FROM bill_items
       WHERE bill_id = ?
       ORDER BY id ASC`,
      [billId]
    ),
    pool.execute<ExistingBillRow[]>(
      `SELECT id, bill_code, total_amount FROM bills ORDER BY id DESC`
    ),
    getFullRestaurantSettings(),
  ]);

  const billRow = billRows[0];
  if (!billRow) {
    notFound();
  }

  const lastId = Number(allBillRows[0]?.id ?? 0);
  const nextBillCode = `BILL-${lastId + 1}`;
  const existingBills: BillOption[] = allBillRows.map((row) => ({
    id: Number(row.id),
    billCode: row.bill_code,
    totalAmount: Number(row.total_amount),
  }));

  const initialBill: BillDetail = {
    id: Number(billRow.id),
    billCode: billRow.bill_code,
    tableId: billRow.table_id ? Number(billRow.table_id) : null,
    tableName: billRow.table_name ?? null,
    attenderId: billRow.attender_id ? Number(billRow.attender_id) : null,
    attenderName: billRow.attender_name ?? null,
    totalItems: Number(billRow.total_items),
    totalAmount: Number(billRow.total_amount),
    createdAt:
      billRow.created_at instanceof Date
        ? billRow.created_at.toISOString()
        : String(billRow.created_at),
    items: itemRows.map((row) => ({
      id: Number(row.id),
      menuItemId: row.menu_item_id ? Number(row.menu_item_id) : null,
      categoryId: row.category_id ? Number(row.category_id) : null,
      categoryName: row.category_name ?? null,
      itemName: row.item_name,
      unitAmount: Number(row.unit_amount),
      quantity: Number(row.quantity),
      amount: Number(row.amount),
    })),
  };

  return (
    <BillEditorClient
      key={initialBill.id}
      restaurant={restaurant}
      initialBill={initialBill}
      nextBillCode={nextBillCode}
      existingBills={existingBills}
    />
  );
}

export default function EditBillPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <div className="h-10 w-52 rounded-full soft-recessed opacity-60" />
          <div className="h-28 w-full soft-extruded rounded-[28px] opacity-70 animate-pulse" />
          <div className="h-64 w-full soft-extruded rounded-[32px] opacity-70 animate-pulse" />
        </div>
      }
    >
      <EditBillContent params={params} />
    </Suspense>
  );
}
