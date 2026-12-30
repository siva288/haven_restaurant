"use client";

import {
  formatInr,
  formatReceiptDate,
  type BillLineItem,
} from "@/components/billing/types";
import type { FullRestaurantSettings } from "@/lib/settings";

interface ThermalReceiptProps {
  restaurant: FullRestaurantSettings;
  billCode: string;
  createdAt?: string;
  tableName?: string | null;
  attenderName?: string | null;
  items: BillLineItem[];
  totalItems: number;
  totalAmount: number;
}

/**
 * 80mm thermal receipt layout rendered exclusively in @media print.
 */
export function ThermalReceipt({
  restaurant,
  billCode,
  createdAt,
  tableName,
  attenderName,
  items,
  totalItems,
  totalAmount,
}: ThermalReceiptProps) {
  return (
    <div className="hidden print:block w-[72mm] mx-auto bg-white text-black font-mono text-[11px] leading-[1.4]">
      <div className="text-center space-y-1">
        {restaurant.logoUrl ? (
          <div className="w-14 h-14 mx-auto rounded-full overflow-hidden mb-1">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={restaurant.logoUrl}
              alt={restaurant.restaurantName}
              className="w-full h-full object-cover"
            />
          </div>
        ) : null}
        <p className="text-[14px] font-bold uppercase tracking-wide">
          {restaurant.restaurantName}
        </p>
        {restaurant.address ? (
          <p className="text-[10px] whitespace-pre-line">{restaurant.address}</p>
        ) : null}
        {restaurant.phone ? (
          <p className="text-[10px]">Tel: {restaurant.phone}</p>
        ) : null}
        {restaurant.email ? (
          <p className="text-[10px]">{restaurant.email}</p>
        ) : null}
        {restaurant.gstin ? (
          <p className="text-[10px] font-semibold">GSTIN: {restaurant.gstin}</p>
        ) : null}
      </div>

      <div className="border-t border-dashed border-black my-2" />

      <div className="flex items-center justify-between text-[10px]">
        <span className="font-semibold">{billCode}</span>
        <span>{formatReceiptDate(createdAt)}</span>
      </div>
      {tableName || attenderName ? (
        <div className="flex items-center justify-between text-[10px] mt-0.5">
          <span>{tableName ? `Table: ${tableName}` : ""}</span>
          <span>{attenderName ? `Attender: ${attenderName}` : ""}</span>
        </div>
      ) : null}

      <div className="border-t border-dashed border-black my-2" />

      <table className="w-full border-collapse text-[10px]">
        <thead>
          <tr className="border-b border-dashed border-black text-left">
            <th className="py-1 pr-1 font-semibold">Item</th>
            <th className="py-1 px-1 text-center font-semibold">Qty</th>
            <th className="py-1 px-1 text-right font-semibold">Rate</th>
            <th className="py-1 pl-1 text-right font-semibold">Total Amount</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, idx) => (
            <tr key={`${item.menuItemId ?? "x"}-${idx}`}>
              <td className="py-1 pr-1 align-top">{item.itemName}</td>
              <td className="py-1 px-1 text-center align-top tabular-nums">
                {item.quantity}
              </td>
              <td className="py-1 px-1 text-right align-top tabular-nums whitespace-nowrap">
                {formatInr(item.unitAmount)}
              </td>
              <td className="py-1 pl-1 text-right align-top tabular-nums whitespace-nowrap">
                {formatInr(item.amount)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="border-t border-dashed border-black my-2" />

      <div className="space-y-1">
        <div className="flex items-center justify-between text-[11px]">
          <span>Total Items</span>
          <span className="tabular-nums font-semibold">{totalItems}</span>
        </div>
        <div className="flex items-center justify-between text-[14px] font-bold">
          <span>TOTAL</span>
          <span className="tabular-nums">{formatInr(totalAmount)}</span>
        </div>
      </div>

      <div className="border-t border-dashed border-black my-2" />

      <p className="text-center text-[10px] pt-1">
        Thank you for dining with us!
      </p>

      {/* Chef / Kitchen Copy */}
      <div className="break-before-page pt-2">
        <div className="text-center border-y border-dashed border-black py-1.5 mb-2">
          <p className="text-[13px] font-bold uppercase tracking-wider">
            Chef / Kitchen Copy
          </p>
        </div>

        <div className="space-y-0.5 text-[10px]">
          <div className="flex items-center justify-between">
            <span>
              Bill ID: <strong className="font-semibold">{billCode}</strong>
            </span>
            <span>{formatReceiptDate(createdAt)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span>
              Table:{" "}
              <strong className="font-semibold">{tableName || "—"}</strong>
            </span>
            <span>
              Attender:{" "}
              <strong className="font-semibold">{attenderName || "—"}</strong>
            </span>
          </div>
        </div>

        <div className="border-t border-dashed border-black my-2" />

        <table className="w-full border-collapse text-[11px]">
          <thead>
            <tr className="border-b border-dashed border-black text-left">
              <th className="py-1 pr-2 font-semibold">Item</th>
              <th className="py-1 pl-2 text-right font-semibold">Qty</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, idx) => (
              <tr key={`chef-${item.menuItemId ?? "x"}-${idx}`}>
                <td className="py-1.5 pr-2 align-top font-medium">
                  {item.itemName}
                </td>
                <td className="py-1.5 pl-2 text-right align-top font-bold tabular-nums whitespace-nowrap">
                  {item.quantity}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="border-t border-dashed border-black my-2" />

        <div className="flex items-center justify-between text-[11px]">
          <span>Total Items</span>
          <span className="tabular-nums font-bold">{totalItems}</span>
        </div>
      </div>
    </div>
  );
}
