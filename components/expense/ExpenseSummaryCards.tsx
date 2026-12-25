"use client";

import { formatInr, type ExpenseTab } from "@/components/expense/types";

interface ExpenseSummaryCardsProps {
  activeTab: ExpenseTab;
  loadingStaff: boolean;
  totalSalary: number;
  staffCount: number;
  loadingGrocery: boolean;
  totalGroceryAmount: number;
  totalGroceryCount: number;
}

export function ExpenseSummaryCards({
  activeTab,
  loadingStaff,
  totalSalary,
  staffCount,
  loadingGrocery,
  totalGroceryAmount,
  totalGroceryCount,
}: ExpenseSummaryCardsProps) {
  if (activeTab === "staff") {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
        <div className="soft-extruded rounded-[28px] px-6 py-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-full soft-extruded flex items-center justify-center shrink-0 text-primary">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-5 h-5"
            >
              <rect width="20" height="12" x="2" y="6" rx="2" />
              <circle cx="12" cy="12" r="2" />
              <path d="M6 12h.01M18 12h.01" />
            </svg>
          </div>
          <div>
            <p className="text-[11px] font-semibold tracking-[0.08em] uppercase text-on-surface-variant">
              Total Salary Amount
            </p>
            <p className="mt-1 font-mono tabular-nums text-[28px] leading-[34px] font-medium text-on-surface">
              {loadingStaff ? "—" : formatInr(totalSalary)}
            </p>
          </div>
        </div>

        <div className="soft-extruded rounded-[28px] px-6 py-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-full soft-extruded flex items-center justify-center shrink-0 text-[var(--secondary)]">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-5 h-5"
            >
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
          </div>
          <div>
            <p className="text-[11px] font-semibold tracking-[0.08em] uppercase text-on-surface-variant">
              Staff Count
            </p>
            <p className="mt-1 font-mono tabular-nums text-[28px] leading-[34px] font-medium text-on-surface">
              {loadingStaff ? "—" : staffCount}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
      <div className="soft-extruded rounded-[28px] px-6 py-5 flex items-center gap-4">
        <div className="w-12 h-12 rounded-full soft-extruded flex items-center justify-center shrink-0 text-[var(--secondary)]">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-5 h-5"
          >
            <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
            <path d="M3 6h18" />
            <path d="M16 10a4 4 0 0 1-8 0" />
          </svg>
        </div>
        <div>
          <p className="text-[11px] font-semibold tracking-[0.08em] uppercase text-on-surface-variant">
            Total Item Count
          </p>
          <p className="mt-1 font-mono tabular-nums text-[28px] leading-[34px] font-medium text-on-surface">
            {loadingGrocery ? "—" : totalGroceryCount}
          </p>
        </div>
      </div>

      <div className="soft-extruded rounded-[28px] px-6 py-5 flex items-center gap-4">
        <div className="w-12 h-12 rounded-full soft-extruded flex items-center justify-center shrink-0 text-primary">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-5 h-5"
          >
            <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
            <path d="M8 7h8" />
            <path d="M8 11h8" />
            <path d="M8 15h5" />
          </svg>
        </div>
        <div>
          <p className="text-[11px] font-semibold tracking-[0.08em] uppercase text-on-surface-variant">
            Total Amount
          </p>
          <p className="mt-1 font-mono tabular-nums text-[28px] leading-[34px] font-medium text-on-surface">
            {loadingGrocery ? "—" : formatInr(totalGroceryAmount)}
          </p>
        </div>
      </div>
    </div>
  );
}
