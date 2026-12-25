"use client";

import { useState } from "react";
import { ExpenseRowActions } from "@/components/expense/ExpenseRowActions";
import { StaffSalaryModal } from "@/components/expense/StaffSalaryModal";
import {
  formatDate,
  formatInr,
  type StaffFilterMode,
  type StaffSalaryRecord,
} from "@/components/expense/types";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { DataTable, type DataTableHeader } from "@/components/ui/DataTable";
import { DateRangePicker } from "@/components/ui/DateRangePicker";
import { SoftButton } from "@/components/ui/SoftButton";
import { useToast } from "@/components/ui/Toaster";

const ITEMS_PER_PAGE = 5;

const MONTH_OPTIONS = [
  { value: 1, label: "January" },
  { value: 2, label: "February" },
  { value: 3, label: "March" },
  { value: 4, label: "April" },
  { value: 5, label: "May" },
  { value: 6, label: "June" },
  { value: 7, label: "July" },
  { value: 8, label: "August" },
  { value: 9, label: "September" },
  { value: 10, label: "October" },
  { value: 11, label: "November" },
  { value: 12, label: "December" },
];

interface StaffExpenseTabProps {
  records: StaffSalaryRecord[];
  loading: boolean;
  search: string;
  filterMode: StaffFilterMode;
  month: number;
  year: number;
  fromDate: string;
  toDate: string;
  currentYear: number;
  onSearchChange: (value: string) => void;
  onFilterModeChange: (value: StaffFilterMode) => void;
  onMonthChange: (value: number) => void;
  onYearChange: (value: number) => void;
  onFromDateChange: (value: string) => void;
  onToDateChange: (value: string) => void;
  onRefresh: () => void;
}

export function StaffExpenseTab({
  records,
  loading,
  search,
  filterMode,
  month,
  year,
  fromDate,
  toDate,
  currentYear,
  onSearchChange,
  onFilterModeChange,
  onMonthChange,
  onYearChange,
  onFromDateChange,
  onToDateChange,
  onRefresh,
}: StaffExpenseTabProps) {
  const { showToast } = useToast();
  const [currentPage, setCurrentPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<StaffSalaryRecord | null>(
    null
  );
  const [deletingRecord, setDeletingRecord] =
    useState<StaffSalaryRecord | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const startYear = 2025;
  const yearOptions = Array.from(
    { length: Math.max(1, currentYear - startYear + 1) },
    (_, idx) => startYear + idx
  );

  const totalPages = Math.max(1, Math.ceil(records.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedRecords = records.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );

  async function handleConfirmDelete() {
    if (!deletingRecord) return;
    setIsDeleting(true);
    try {
      const response = await fetch(`/api/expenses/staff/${deletingRecord.id}`, {
        method: "DELETE",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        showToast({
          variant: "error",
          title: "Delete Failed",
          description:
            typeof data.error === "string"
              ? data.error
              : "Unable to delete staff salary.",
        });
        return;
      }

      showToast({
        variant: "success",
        title: "Salary Deleted",
        description: `Removed salary entry for ${deletingRecord.staffName}.`,
      });
      setDeletingRecord(null);
      onRefresh();
    } catch {
      showToast({
        variant: "error",
        title: "Connection Error",
        description: "Unable to delete staff salary right now.",
      });
    } finally {
      setIsDeleting(false);
    }
  }

  const headers: DataTableHeader<StaffSalaryRecord>[] = [
    {
      key: "staffName",
      label: "Staff Name",
      render: (row) => (
        <span className="font-semibold text-[15px] text-on-surface">
          {row.staffName}
        </span>
      ),
    },
    {
      key: "salary",
      label: "Salary",
      align: "right",
      cellClassName:
        "whitespace-nowrap font-mono tabular-nums text-[14px] font-medium text-on-surface",
      render: (row) => formatInr(row.salary),
    },
    {
      key: "createdAt",
      label: "Date",
      align: "right",
      cellClassName:
        "whitespace-nowrap font-mono tabular-nums text-[13px] text-on-surface-variant",
      render: (row) => formatDate(row.createdAt),
    },
    {
      key: "actions",
      label: "Actions",
      align: "right",
      cellClassName: "whitespace-nowrap",
      render: (row) => (
        <ExpenseRowActions
          label={row.staffName}
          onEdit={() => {
            setEditingRecord(row);
            setModalOpen(true);
          }}
          onDelete={() => setDeletingRecord(row)}
        />
      ),
    },
  ];

  return (
    <>
      <DataTable<StaffSalaryRecord>
        ariaLabel="Staff salary records"
        toolbar={
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
              <div className="soft-recessed rounded-full flex items-center gap-2.5 px-4 h-11 sm:w-[260px] focus-within:ring-2 focus-within:ring-primary/25 transition-shadow">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-4 h-4 text-outline shrink-0"
                >
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.3-4.3" />
                </svg>
                <input
                  id="staff-search"
                  name="staffSearch"
                  type="search"
                  value={search}
                  onChange={(e) => {
                    onSearchChange(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Filter staff name..."
                  aria-label="Filter staff name"
                  className="w-full bg-transparent text-[14px] text-on-surface placeholder:text-on-surface-variant/75 focus:outline-none"
                />
              </div>

              <div className="soft-recessed rounded-full flex items-center px-4 h-11 min-w-[140px]">
                <select
                  id="staff-filter-mode"
                  name="staffFilterMode"
                  aria-label="Staff filter type"
                  value={filterMode}
                  onChange={(e) => {
                    onFilterModeChange(e.target.value as StaffFilterMode);
                    setCurrentPage(1);
                  }}
                  className="w-full bg-transparent text-[13px] font-medium text-on-surface focus:outline-none cursor-pointer"
                >
                  <option value="all">All</option>
                  <option value="month">Month &amp; Year</option>
                  <option value="range">Date Range</option>
                </select>
              </div>

              {filterMode === "month" ? (
                <>
                  <div className="soft-recessed rounded-full flex items-center px-4 h-11 min-w-[150px]">
                    <select
                      aria-label="Filter by month"
                      value={month}
                      onChange={(e) => {
                        onMonthChange(Number(e.target.value));
                        setCurrentPage(1);
                      }}
                      className="w-full bg-transparent text-[13px] font-medium text-on-surface focus:outline-none cursor-pointer"
                    >
                      {MONTH_OPTIONS.map((m) => (
                        <option key={m.value} value={m.value}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="soft-recessed rounded-full flex items-center px-4 h-11 min-w-[120px]">
                    <select
                      aria-label="Filter by year"
                      value={year}
                      onChange={(e) => {
                        onYearChange(Number(e.target.value));
                        setCurrentPage(1);
                      }}
                      className="w-full bg-transparent font-mono tabular-nums text-[13px] font-medium text-on-surface focus:outline-none cursor-pointer"
                    >
                      {yearOptions.map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              ) : null}

              {filterMode === "range" ? (
                <DateRangePicker
                  size="md"
                  fromDate={fromDate}
                  toDate={toDate}
                  ariaLabel="Staff salary date range"
                  onChange={(nextFrom, nextTo) => {
                    onFromDateChange(nextFrom);
                    onToDateChange(nextTo);
                    setCurrentPage(1);
                  }}
                />
              ) : null}
            </div>

            <SoftButton
              variant="primary"
              onClick={() => {
                setEditingRecord(null);
                setModalOpen(true);
              }}
              className="!h-11 shrink-0"
              icon={
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-4 h-4"
                >
                  <path d="M12 5v14" />
                  <path d="M5 12h14" />
                </svg>
              }
            >
              Add Salary
            </SoftButton>
          </div>
        }
        headers={headers}
        rows={paginatedRecords}
        getRowKey={(row) => row.id}
        loading={loading}
        emptyState={
          <p className="text-[14px] text-on-surface-variant">
            No staff salary records found for this period.
          </p>
        }
        pagination={{
          currentPage: safePage,
          totalPages,
          totalItems: records.length,
          pageSize: ITEMS_PER_PAGE,
          itemLabel: "staff",
          itemPluralLabel: "staff",
          onPageChange: setCurrentPage,
        }}
      />

      {modalOpen ? (
        <StaffSalaryModal
          key={editingRecord?.id ?? "new"}
          editingRecord={editingRecord}
          onClose={() => {
            setModalOpen(false);
            setEditingRecord(null);
          }}
          onSaved={(isEdit) => {
            if (!isEdit) setCurrentPage(1);
            onRefresh();
          }}
        />
      ) : null}

      <ConfirmModal
        open={Boolean(deletingRecord)}
        title="Delete Staff Salary?"
        description={
          deletingRecord
            ? `Are you sure you want to delete the salary record for "${deletingRecord.staffName}"? This action cannot be undone.`
            : ""
        }
        confirmLabel="Delete Salary"
        cancelLabel="Cancel"
        loading={isDeleting}
        variant="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!isDeleting) setDeletingRecord(null);
        }}
      />
    </>
  );
}
