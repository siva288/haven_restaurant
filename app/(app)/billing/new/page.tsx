import type { Metadata } from "next";
import type { RowDataPacket } from "mysql2";
import { connection } from "next/server";
import { Suspense } from "react";
import { BillEditorClient } from "@/components/billing/BillEditorClient";
import type { BillOption } from "@/components/billing/types";
import { getPool } from "@/lib/db";
import { getFullRestaurantSettings, getRestaurantProfile } from "@/lib/settings";

interface ExistingBillRow extends RowDataPacket {
  id: number;
  bill_code: string;
  total_amount: string | number;
}

export async function generateMetadata(): Promise<Metadata> {
  const profile = await getRestaurantProfile();
  return { title: profile.restaurantName };
}

async function CreateBillContent() {
  await connection();
  const pool = getPool();

  const [[billRows], restaurant] = await Promise.all([
    pool.execute<ExistingBillRow[]>(
      `SELECT id, bill_code, total_amount FROM bills ORDER BY id DESC`
    ),
    getFullRestaurantSettings(),
  ]);

  const lastId = Number(billRows[0]?.id ?? 0);
  const nextBillCode = `BILL-${lastId + 1}`;
  const existingBills: BillOption[] = billRows.map((row) => ({
    id: Number(row.id),
    billCode: row.bill_code,
    totalAmount: Number(row.total_amount),
  }));

  return (
    <BillEditorClient
      restaurant={restaurant}
      nextBillCode={nextBillCode}
      existingBills={existingBills}
    />
  );
}

export default function CreateBillPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <div className="w-full h-[68px] rounded-[28px] sm:rounded-full soft-extruded opacity-75 animate-pulse" />
          <div className="h-96 w-full soft-extruded rounded-[32px] opacity-70 animate-pulse" />
        </div>
      }
    >
      <CreateBillContent />
    </Suspense>
  );
}
