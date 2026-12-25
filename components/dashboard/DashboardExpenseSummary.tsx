"use client";

import { useEffect, useState } from "react";
import { DateRangePicker } from "@/components/ui/DateRangePicker";

interface ExpenseSummaryData {
  totalStaffSalary: number;
  staffCount: number;
  totalGroceryItems: number;
  totalGroceryAmount: number;
}

function getDefaultDateRange(): { from: string; to: string } {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return {
    from: `${year}-${month}-01`,
    to: `${year}-${month}-${day}`,
  };
}

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function DashboardExpenseSummary() {
  const defaults = getDefaultDateRange();
  const [filterMode, setFilterMode] = useState<"all" | "range">("all");
  const [fromDate, setFromDate] = useState(defaults.from);
  const [toDate, setToDate] = useState(defaults.to);
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<ExpenseSummaryData>({
    totalStaffSalary: 0,
    staffCount: 0,
    totalGroceryItems: 0,
    totalGroceryAmount: 0,
  });

  useEffect(() => {
    let cancelled = false;
    async function loadSummary() {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          mode: filterMode,
          from: fromDate,
          to: toDate,
        });
        const response = await fetch(`/api/expenses/summary?${params}`);
        if (!response.ok) return;
        const data = await response.json().catch(() => null);
        if (cancelled || !data?.summary) return;
        setSummary(data.summary);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    loadSummary();
    return () => {
      cancelled = true;
    };
  }, [filterMode, fromDate, toDate]);

  return (
    <section
      aria-label="Expense summary"
      className="mt-6 w-full soft-extruded rounded-[32px] p-6 sm:p-7"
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
              <path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" />
              <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" />
            </svg>
          </div>
          <div>
            <p className="text-[11px] font-semibold tracking-[0.08em] uppercase text-on-surface-variant">
              Expense Summary
            </p>
            <h2 className="mt-0.5 font-serif text-[24px] leading-[28px] text-on-surface font-normal">
              Staff &amp; Grocery Spend
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="soft-recessed rounded-full flex items-center px-3.5 h-9 min-w-[120px]">
            <select
              aria-label="Expense summary filter type"
              value={filterMode}
              onChange={(e) =>
                setFilterMode(e.target.value as "all" | "range")
              }
              className="w-full bg-transparent text-[12px] font-medium text-on-surface focus:outline-none cursor-pointer"
            >
              <option value="all">All</option>
              <option value="range">Date Range</option>
            </select>
          </div>

          {filterMode === "range" ? (
            <DateRangePicker
              size="sm"
              align="right"
              fromDate={fromDate}
              toDate={toDate}
              ariaLabel="Expense summary date range"
              onChange={(nextFrom, nextTo) => {
                setFromDate(nextFrom);
                setToDate(nextTo);
              }}
            />
          ) : null}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="soft-recessed rounded-[22px] px-5 py-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-full soft-extruded flex items-center justify-center shrink-0 text-primary">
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
          <div className="min-w-0">
            <p className="text-[11px] font-semibold tracking-[0.06em] uppercase text-on-surface-variant truncate">
              Total Staff Salary
            </p>
            <p className="mt-1 font-mono tabular-nums text-[20px] font-semibold text-on-surface truncate">
              {loading ? "—" : formatInr(summary.totalStaffSalary)}
            </p>
          </div>
        </div>

        <div className="soft-recessed rounded-[22px] px-5 py-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-full soft-extruded flex items-center justify-center shrink-0 text-[var(--secondary)]">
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
          <div className="min-w-0">
            <p className="text-[11px] font-semibold tracking-[0.06em] uppercase text-on-surface-variant truncate">
              Staff Count
            </p>
            <p className="mt-1 font-mono tabular-nums text-[20px] font-semibold text-on-surface">
              {loading ? "—" : summary.staffCount}
            </p>
          </div>
        </div>

        <div className="soft-recessed rounded-[22px] px-5 py-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-full soft-extruded flex items-center justify-center shrink-0 text-[var(--secondary)]">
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
          <div className="min-w-0">
            <p className="text-[11px] font-semibold tracking-[0.06em] uppercase text-on-surface-variant truncate">
              Total Grocery Items
            </p>
            <p className="mt-1 font-mono tabular-nums text-[20px] font-semibold text-on-surface">
              {loading ? "—" : summary.totalGroceryItems}
            </p>
          </div>
        </div>

        <div className="soft-recessed rounded-[22px] px-5 py-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-full soft-extruded flex items-center justify-center shrink-0 text-primary">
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
          <div className="min-w-0">
            <p className="text-[11px] font-semibold tracking-[0.06em] uppercase text-on-surface-variant truncate">
              Total Grocery Amount
            </p>
            <p className="mt-1 font-mono tabular-nums text-[20px] font-semibold text-on-surface truncate">
              {loading ? "—" : formatInr(summary.totalGroceryAmount)}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
