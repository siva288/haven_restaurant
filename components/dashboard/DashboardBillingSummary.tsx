"use client";

import { useEffect, useState } from "react";
import { DateRangePicker } from "@/components/ui/DateRangePicker";

interface BillingSummaryData {
  totalBillingCount: number;
  totalBillingAmount: number;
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

export function DashboardBillingSummary() {
  const defaults = getDefaultDateRange();
  const [filterMode, setFilterMode] = useState<"all" | "range">("all");
  const [fromDate, setFromDate] = useState(defaults.from);
  const [toDate, setToDate] = useState(defaults.to);
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<BillingSummaryData>({
    totalBillingCount: 0,
    totalBillingAmount: 0,
  });

  useEffect(() => {
    let cancelled = false;
    async function loadSummary() {
      try {
        const params = new URLSearchParams({
          mode: filterMode,
          from: fromDate,
          to: toDate,
        });
        const response = await fetch(`/api/bills/summary?${params}`);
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
      aria-label="Billing summary"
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
              <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
              <path d="M8 7h8" />
              <path d="M8 11h8" />
              <path d="M8 15h5" />
            </svg>
          </div>
          <div>
            <p className="text-[11px] font-semibold tracking-[0.08em] uppercase text-on-surface-variant">
              Billing Summary
            </p>
            <h2 className="mt-0.5 font-serif text-[24px] leading-[28px] text-on-surface font-normal">
              Invoices &amp; Revenue
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="soft-recessed rounded-full flex items-center px-3.5 h-9 min-w-[120px]">
            <select
              aria-label="Billing summary filter type"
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
              ariaLabel="Billing summary date range"
              onChange={(nextFrom, nextTo) => {
                setFromDate(nextFrom);
                setToDate(nextTo);
              }}
            />
          ) : null}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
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
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" x2="8" y1="13" y2="13" />
              <line x1="16" x2="8" y1="17" y2="17" />
            </svg>
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold tracking-[0.06em] uppercase text-on-surface-variant truncate">
              Total Billing Count
            </p>
            <p className="mt-1 font-mono tabular-nums text-[20px] font-semibold text-on-surface">
              {loading ? "—" : summary.totalBillingCount}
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
              <rect width="20" height="12" x="2" y="6" rx="2" />
              <circle cx="12" cy="12" r="2" />
              <path d="M6 12h.01M18 12h.01" />
            </svg>
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold tracking-[0.06em] uppercase text-on-surface-variant truncate">
              Total Billing Amount
            </p>
            <p className="mt-1 font-mono tabular-nums text-[20px] font-semibold text-on-surface truncate">
              {loading ? "—" : formatInr(summary.totalBillingAmount)}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
