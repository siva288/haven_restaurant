"use client";

import { useState } from "react";
import { ExpenseRowActions } from "@/components/expense/ExpenseRowActions";
import { GroceryExpenseModal } from "@/components/expense/GroceryExpenseModal";
import {
  formatDate,
  formatInr,
  type GroceryExpenseRecord,
  type GroceryFilterMode,
} from "@/components/expense/types";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { DataTable, type DataTableHeader } from "@/components/ui/DataTable";
import { DateRangePicker } from "@/components/ui/DateRangePicker";
import { SoftButton } from "@/components/ui/SoftButton";
import { useToast } from "@/components/ui/Toaster";

const ITEMS_PER_PAGE = 5;

interface GroceryExpenseTabProps {
  records: GroceryExpenseRecord[];
  loading: boolean;
  search: string;
  filterMode: GroceryFilterMode;
  fromDate: string;
  toDate: string;
  onSearchChange: (value: string) => void;
  onFilterModeChange: (value: GroceryFilterMode) => void;
  onFromDateChange: (value: string) => void;
  onToDateChange: (value: string) => void;
  onRefresh: () => void;
}

export function GroceryExpenseTab({
  records,
  loading,
  search,
  filterMode,
  fromDate,
  toDate,
  onSearchChange,
  onFilterModeChange,
  onFromDateChange,
  onToDateChange,
  onRefresh,
}: GroceryExpenseTabProps) {
  const { showToast } = useToast();
  const [currentPage, setCurrentPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] =
    useState<GroceryExpenseRecord | null>(null);
  const [deletingRecord, setDeletingRecord] =
    useState<GroceryExpenseRecord | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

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
      const response = await fetch(
        `/api/expenses/grocery/${deletingRecord.id}`,
        { method: "DELETE" }
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        showToast({
          variant: "error",
          title: "Delete Failed",
          description:
            typeof data.error === "string"
              ? data.error
              : "Unable to delete grocery expense.",
        });
        return;
      }

      showToast({
        variant: "success",
        title: "Grocery Deleted",
        description: `Removed "${deletingRecord.itemName}".`,
      });
      setDeletingRecord(null);
      onRefresh();
    } catch {
      showToast({
        variant: "error",
        title: "Connection Error",
        description: "Unable to delete grocery expense right now.",
      });
    } finally {
      setIsDeleting(false);
    }
  }

  const headers: DataTableHeader<GroceryExpenseRecord>[] = [
    {
      key: "itemName",
      label: "Item Name",
      render: (row) => (
        <span className="font-semibold text-[15px] text-on-surface">
          {row.itemName}
        </span>
      ),
    },
    {
      key: "amount",
      label: "Price",
      align: "right",
      cellClassName:
        "whitespace-nowrap font-mono tabular-nums text-[14px] font-medium text-on-surface",
      render: (row) => formatInr(row.amount),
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
          label={row.itemName}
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
      <DataTable<GroceryExpenseRecord>
        ariaLabel="Grocery expense records"
        toolbar={
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 flex-1">
              <div className="soft-recessed rounded-full flex items-center gap-2.5 px-4 h-11 sm:w-[240px] focus-within:ring-2 focus-within:ring-primary/25 transition-shadow">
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
                  id="grocery-search"
                  name="grocerySearch"
                  type="search"
                  value={search}
                  onChange={(e) => {
                    onSearchChange(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Filter item name..."
                  aria-label="Filter grocery item name"
                  className="w-full bg-transparent text-[14px] text-on-surface placeholder:text-on-surface-variant/75 focus:outline-none"
                />
              </div>

              <div className="soft-recessed rounded-full flex items-center px-4 h-11 min-w-[140px]">
                <select
                  id="grocery-filter-mode"
                  name="groceryFilterMode"
                  aria-label="Grocery filter type"
                  value={filterMode}
                  onChange={(e) => {
                    onFilterModeChange(e.target.value as GroceryFilterMode);
                    setCurrentPage(1);
                  }}
                  className="w-full bg-transparent text-[13px] font-medium text-on-surface focus:outline-none cursor-pointer"
                >
                  <option value="all">All</option>
                  <option value="range">Date Range</option>
                </select>
              </div>

              {filterMode === "range" ? (
                <DateRangePicker
                  size="md"
                  fromDate={fromDate}
                  toDate={toDate}
                  ariaLabel="Grocery expense date range"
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
              Add Grocery
            </SoftButton>
          </div>
        }
        headers={headers}
        rows={paginatedRecords}
        getRowKey={(row) => row.id}
        loading={loading}
        emptyState={
          <p className="text-[14px] text-on-surface-variant">
            No grocery expenses found for this date range.
          </p>
        }
        pagination={{
          currentPage: safePage,
          totalPages,
          totalItems: records.length,
          pageSize: ITEMS_PER_PAGE,
          itemLabel: "item",
          onPageChange: setCurrentPage,
        }}
      />

      {modalOpen ? (
        <GroceryExpenseModal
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
        title="Delete Grocery Expense?"
        description={
          deletingRecord
            ? `Are you sure you want to delete "${deletingRecord.itemName}"? This action cannot be undone.`
            : ""
        }
        confirmLabel="Delete Grocery"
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
