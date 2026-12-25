"use client";

import { useEffect, useState } from "react";
import { ExpenseSummaryCards } from "@/components/expense/ExpenseSummaryCards";
import { GroceryExpenseTab } from "@/components/expense/GroceryExpenseTab";
import { StaffExpenseTab } from "@/components/expense/StaffExpenseTab";
import {
  getDefaultDateRange,
  type ExpenseTab,
  type GroceryExpenseRecord,
  type GroceryFilterMode,
  type StaffFilterMode,
  type StaffSalaryRecord,
} from "@/components/expense/types";
import { PageHeader } from "@/components/ui/PageHeader";

export function ExpenseClient() {
  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();
  const defaultRange = getDefaultDateRange();

  const [activeTab, setActiveTab] = useState<ExpenseTab>("staff");

  // Staff tab state
  const [staffSearch, setStaffSearch] = useState("");
  const [staffFilterMode, setStaffFilterMode] =
    useState<StaffFilterMode>("all");
  const [staffMonth, setStaffMonth] = useState<number>(currentMonth);
  const [staffYear, setStaffYear] = useState<number>(currentYear);
  const [staffFrom, setStaffFrom] = useState(defaultRange.from);
  const [staffTo, setStaffTo] = useState(defaultRange.to);
  const [staffRecords, setStaffRecords] = useState<StaffSalaryRecord[]>([]);
  const [totalSalary, setTotalSalary] = useState(0);
  const [staffCount, setStaffCount] = useState(0);
  const [loadingStaff, setLoadingStaff] = useState(true);
  const [staffRefreshKey, setStaffRefreshKey] = useState(0);

  // Grocery tab state
  const [grocerySearch, setGrocerySearch] = useState("");
  const [groceryFilterMode, setGroceryFilterMode] =
    useState<GroceryFilterMode>("all");
  const [groceryFrom, setGroceryFrom] = useState(defaultRange.from);
  const [groceryTo, setGroceryTo] = useState(defaultRange.to);
  const [groceryRecords, setGroceryRecords] = useState<GroceryExpenseRecord[]>(
    []
  );
  const [totalGroceryAmount, setTotalGroceryAmount] = useState(0);
  const [totalGroceryCount, setTotalGroceryCount] = useState(0);
  const [loadingGrocery, setLoadingGrocery] = useState(true);
  const [groceryRefreshKey, setGroceryRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function fetchStaff() {
      try {
        const params = new URLSearchParams({
          search: staffSearch.trim(),
          mode: staffFilterMode,
          month: String(staffMonth),
          year: String(staffYear),
          from: staffFrom,
          to: staffTo,
        });
        const response = await fetch(`/api/expenses/staff?${params}`);
        if (!response.ok) return;
        const data = await response.json().catch(() => null);
        if (cancelled || !data) return;
        setStaffRecords(Array.isArray(data.records) ? data.records : []);
        setTotalSalary(Number(data.totalSalary ?? 0));
        setStaffCount(Number(data.staffCount ?? 0));
      } finally {
        if (!cancelled) {
          setLoadingStaff(false);
        }
      }
    }
    fetchStaff();
    return () => {
      cancelled = true;
    };
  }, [
    staffSearch,
    staffFilterMode,
    staffMonth,
    staffYear,
    staffFrom,
    staffTo,
    staffRefreshKey,
  ]);

  useEffect(() => {
    let cancelled = false;
    async function fetchGrocery() {
      try {
        const params = new URLSearchParams({
          search: grocerySearch.trim(),
          mode: groceryFilterMode,
          from: groceryFrom,
          to: groceryTo,
        });
        const response = await fetch(`/api/expenses/grocery?${params}`);
        if (!response.ok) return;
        const data = await response.json().catch(() => null);
        if (cancelled || !data) return;
        setGroceryRecords(Array.isArray(data.records) ? data.records : []);
        setTotalGroceryAmount(Number(data.totalAmount ?? 0));
        setTotalGroceryCount(Number(data.totalItemCount ?? 0));
      } finally {
        if (!cancelled) {
          setLoadingGrocery(false);
        }
      }
    }
    fetchGrocery();
    return () => {
      cancelled = true;
    };
  }, [
    grocerySearch,
    groceryFilterMode,
    groceryFrom,
    groceryTo,
    groceryRefreshKey,
  ]);

  return (
    <>
      <PageHeader
        title="Expense"
        subtitle="Track monthly staff salaries and daily grocery purchases."
        actions={
          <div
            role="tablist"
            aria-label="Expense categories"
            className="soft-recessed rounded-full p-1 flex items-center gap-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "staff"}
              onClick={() => setActiveTab("staff")}
              className={`rounded-full px-5 h-9 flex items-center gap-2 text-[13px] font-semibold transition-all duration-150 cursor-pointer ${
                activeTab === "staff"
                  ? "soft-extruded text-primary"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-4 h-4"
              >
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
              </svg>
              <span>Staff</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "grocery"}
              onClick={() => setActiveTab("grocery")}
              className={`rounded-full px-5 h-9 flex items-center gap-2 text-[13px] font-semibold transition-all duration-150 cursor-pointer ${
                activeTab === "grocery"
                  ? "soft-extruded text-primary"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-4 h-4"
              >
                <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
                <path d="M3 6h18" />
                <path d="M16 10a4 4 0 0 1-8 0" />
              </svg>
              <span>Grocery</span>
            </button>
          </div>
        }
      />

      <ExpenseSummaryCards
        activeTab={activeTab}
        loadingStaff={loadingStaff}
        totalSalary={totalSalary}
        staffCount={staffCount}
        loadingGrocery={loadingGrocery}
        totalGroceryAmount={totalGroceryAmount}
        totalGroceryCount={totalGroceryCount}
      />

      {activeTab === "staff" ? (
        <StaffExpenseTab
          records={staffRecords}
          loading={loadingStaff}
          search={staffSearch}
          filterMode={staffFilterMode}
          month={staffMonth}
          year={staffYear}
          fromDate={staffFrom}
          toDate={staffTo}
          currentYear={currentYear}
          onSearchChange={setStaffSearch}
          onFilterModeChange={setStaffFilterMode}
          onMonthChange={setStaffMonth}
          onYearChange={setStaffYear}
          onFromDateChange={setStaffFrom}
          onToDateChange={setStaffTo}
          onRefresh={() => setStaffRefreshKey((k) => k + 1)}
        />
      ) : (
        <GroceryExpenseTab
          records={groceryRecords}
          loading={loadingGrocery}
          search={grocerySearch}
          filterMode={groceryFilterMode}
          fromDate={groceryFrom}
          toDate={groceryTo}
          onSearchChange={setGrocerySearch}
          onFilterModeChange={setGroceryFilterMode}
          onFromDateChange={setGroceryFrom}
          onToDateChange={setGroceryTo}
          onRefresh={() => setGroceryRefreshKey((k) => k + 1)}
        />
      )}
    </>
  );
}
