"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Select, { type StylesConfig } from "react-select";
import { ThermalReceipt } from "@/components/billing/ThermalReceipt";
import {
  formatInr,
  type BillDetail,
  type BillSummaryRecord,
  type NamedOption,
} from "@/components/billing/types";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { DataTable, type DataTableHeader } from "@/components/ui/DataTable";
import { PageHeader } from "@/components/ui/PageHeader";
import { useToast } from "@/components/ui/Toaster";
import type { FullRestaurantSettings } from "@/lib/settings";

const ITEMS_PER_PAGE = 5;

interface BillingListClientProps {
  restaurant: FullRestaurantSettings;
}

interface FilterSelectOption {
  value: number | null;
  label: string;
}

const filterSelectStyles: StylesConfig<FilterSelectOption, false> = {
  control: (base, state) => ({
    ...base,
    minHeight: "44px",
    borderRadius: "9999px",
    border: "none",
    backgroundColor: "var(--surface-container-low)",
    boxShadow: state.isFocused
      ? "var(--soft-shadow-recessed), 0 0 0 2px rgba(151, 43, 21, 0.22)"
      : "var(--soft-shadow-recessed)",
    paddingLeft: "6px",
    paddingRight: "6px",
    fontSize: "13px",
    color: "var(--on-surface)",
    cursor: "pointer",
  }),
  valueContainer: (base) => ({ ...base, padding: "2px 8px" }),
  input: (base) => ({ ...base, color: "var(--on-surface)", fontSize: "13px" }),
  placeholder: (base) => ({
    ...base,
    color: "rgba(87, 95, 106, 0.75)",
    fontSize: "13px",
  }),
  indicatorSeparator: () => ({ display: "none" }),
  dropdownIndicator: (base) => ({
    ...base,
    color: "var(--outline)",
    padding: "4px",
  }),
  menu: (base) => ({
    ...base,
    marginTop: "8px",
    borderRadius: "20px",
    border: "none",
    backgroundColor: "var(--surface)",
    boxShadow: "var(--soft-shadow-extruded)",
    padding: "6px",
    zIndex: 30,
  }),
  menuList: (base) => ({ ...base, padding: "2px", maxHeight: "220px" }),
  option: (base, state) => ({
    ...base,
    borderRadius: "14px",
    padding: "8px 12px",
    fontSize: "13px",
    backgroundColor: state.isFocused ? "#DEE6F5" : "transparent",
    color: "var(--on-surface)",
    cursor: "pointer",
  }),
};

function parseQueryId(raw: string | null): number | null {
  if (!raw) return null;
  const num = Number(raw);
  return Number.isInteger(num) && num > 0 ? num : null;
}

const emptySubscribe = () => () => {};

function useIsMounted(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

export function BillingListClient({ restaurant }: BillingListClientProps) {
  const isMounted = useIsMounted();
  const { showToast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState("");
  const selectedTableId = parseQueryId(searchParams.get("tableId"));
  const selectedAttenderId = parseQueryId(searchParams.get("attenderId"));
  const [tables, setTables] = useState<NamedOption[]>([]);
  const [attenders, setAttenders] = useState<NamedOption[]>([]);
  const [bills, setBills] = useState<BillSummaryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);

  const [deletingBill, setDeletingBill] = useState<BillSummaryRecord | null>(
    null
  );
  const [isDeleting, setIsDeleting] = useState(false);

  const [printingBill, setPrintingBill] = useState<BillDetail | null>(null);
  const [liveRestaurant, setLiveRestaurant] =
    useState<FullRestaurantSettings>(restaurant);
  const [loadingPrintId, setLoadingPrintId] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function loadFilters() {
      const [tRes, aRes] = await Promise.all([
        fetch("/api/tables", { cache: "no-store" }),
        fetch("/api/attenders", { cache: "no-store" }),
      ]);
      if (tRes.ok) {
        const tData = await tRes.json().catch(() => null);
        if (!cancelled && Array.isArray(tData?.tables)) setTables(tData.tables);
      }
      if (aRes.ok) {
        const aData = await aRes.json().catch(() => null);
        if (!cancelled && Array.isArray(aData?.attenders))
          setAttenders(aData.attenders);
      }
    }
    loadFilters();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function fetchBills() {
      try {
        const params = new URLSearchParams({
          search: search.trim(),
        });
        if (selectedTableId) params.set("tableId", String(selectedTableId));
        if (selectedAttenderId)
          params.set("attenderId", String(selectedAttenderId));
        const response = await fetch(`/api/bills?${params}`);
        if (!response.ok) return;
        const data = await response.json().catch(() => null);
        if (cancelled || !data) return;
        setBills(Array.isArray(data.bills) ? data.bills : []);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    fetchBills();
    return () => {
      cancelled = true;
    };
  }, [search, selectedTableId, selectedAttenderId, refreshKey]);

  function updateFilterParams(nextTableId: number | null, nextAttenderId: number | null) {
    const params = new URLSearchParams();
    if (nextTableId) params.set("tableId", String(nextTableId));
    if (nextAttenderId) params.set("attenderId", String(nextAttenderId));
    const qs = params.toString();
    router.replace(qs ? `/billing?${qs}` : "/billing", { scroll: false });
    setCurrentPage(1);
  }

  const tableFilterOptions: FilterSelectOption[] = useMemo(
    () => [
      { value: null, label: "All Tables" },
      ...tables.map((t) => ({ value: t.id, label: t.name })),
    ],
    [tables]
  );

  const attenderFilterOptions: FilterSelectOption[] = useMemo(
    () => [
      { value: null, label: "All Attenders" },
      ...attenders.map((a) => ({ value: a.id, label: a.name })),
    ],
    [attenders]
  );

  async function handlePrintBill(billId: number) {
    setLoadingPrintId(billId);
    try {
      const [billRes, settingsRes] = await Promise.all([
        fetch(`/api/bills/${billId}`, { cache: "no-store" }),
        fetch("/api/settings", { cache: "no-store" }),
      ]);
      const data = await billRes.json().catch(() => ({}));
      if (!billRes.ok || !data.bill) {
        showToast({
          variant: "error",
          title: "Print Failed",
          description:
            typeof data.error === "string"
              ? data.error
              : "Unable to load bill for printing.",
        });
        return;
      }
      if (settingsRes.ok) {
        const settingsData = await settingsRes.json().catch(() => null);
        if (settingsData?.settings) {
          setLiveRestaurant(settingsData.settings);
        }
      }
      setPrintingBill(data.bill);
      window.addEventListener(
        "afterprint",
        () => {
          setPrintingBill(null);
        },
        { once: true }
      );
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          window.print();
        });
      });
    } catch {
      showToast({
        variant: "error",
        title: "Connection Error",
        description: "Unable to load bill for printing.",
      });
    } finally {
      setLoadingPrintId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!deletingBill) return;
    setIsDeleting(true);
    try {
      const response = await fetch(`/api/bills/${deletingBill.id}`, {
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
              : "Unable to delete bill.",
        });
        return;
      }

      showToast({
        variant: "success",
        title: "Bill Deleted",
        description: `${deletingBill.billCode} has been removed.`,
      });
      setDeletingBill(null);
      setRefreshKey((k) => k + 1);
    } catch {
      showToast({
        variant: "error",
        title: "Connection Error",
        description: "Unable to delete bill right now.",
      });
    } finally {
      setIsDeleting(false);
    }
  }

  const totalPages = Math.max(1, Math.ceil(bills.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedBills = bills.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );

  const headers: DataTableHeader<BillSummaryRecord>[] = [
    {
      key: "billCode",
      label: "Billing ID",
      cellClassName:
        "whitespace-nowrap font-mono font-semibold text-[14px] text-on-surface",
      render: (row) => row.billCode,
    },
    {
      key: "tableName",
      label: "Table",
      cellClassName: "whitespace-nowrap text-[13px] text-on-surface",
      render: (row) => row.tableName ?? "—",
    },
    {
      key: "attenderName",
      label: "Attender",
      cellClassName: "whitespace-nowrap text-[13px] text-on-surface",
      render: (row) => row.attenderName ?? "—",
    },
    {
      key: "totalItems",
      label: "Total Items",
      align: "center",
      cellClassName:
        "whitespace-nowrap font-mono tabular-nums text-[14px] text-on-surface",
      render: (row) => row.totalItems,
    },
    {
      key: "totalAmount",
      label: "Total Amount",
      align: "right",
      cellClassName:
        "whitespace-nowrap font-mono tabular-nums text-[14px] font-semibold text-on-surface",
      render: (row) => formatInr(row.totalAmount),
    },
    {
      key: "actions",
      label: "Actions",
      align: "right",
      cellClassName: "whitespace-nowrap",
      render: (row) => (
        <div className="flex items-center justify-end gap-2">
          <Link
            href={`/billing/${row.id}`}
            aria-label={`Edit ${row.billCode}`}
            title={`Edit ${row.billCode}`}
            className="w-9 h-9 rounded-full soft-extruded flex items-center justify-center text-on-surface-variant hover:text-primary active:shadow-[var(--soft-shadow-recessed)] transition-all"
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
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
            </svg>
          </Link>

          <button
            type="button"
            onClick={() => handlePrintBill(row.id)}
            disabled={loadingPrintId === row.id}
            aria-label={`Print ${row.billCode}`}
            title={`Print ${row.billCode}`}
            className="w-9 h-9 rounded-full soft-extruded flex items-center justify-center text-primary hover:bg-[#FCDBD4]/50 active:shadow-[var(--soft-shadow-recessed)] transition-all cursor-pointer disabled:opacity-50"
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
              <polyline points="6 9 6 2 18 2 18 9" />
              <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
              <rect width="12" height="8" x="6" y="14" />
            </svg>
          </button>

          <button
            type="button"
            onClick={() => setDeletingBill(row)}
            aria-label={`Delete ${row.billCode}`}
            title={`Delete ${row.billCode}`}
            className="w-9 h-9 rounded-full soft-extruded flex items-center justify-center text-error hover:bg-error-container/60 active:shadow-[var(--soft-shadow-recessed)] transition-all cursor-pointer"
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
              <path d="M3 6h18" />
              <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
              <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
            </svg>
          </button>
        </div>
      ),
    },
  ];

  return (
    <>
      <div className="print:hidden">
        <PageHeader
          title="Billing"
          subtitle="Create guest invoices, print receipts, and manage previously issued bills."
          actions={
            <Link
              href="/billing/new"
              className="soft-button-primary rounded-full h-10 px-5 flex items-center justify-center gap-2 text-[14px] font-semibold leading-[20px] tracking-[0.1px]"
            >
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
              <span>Create Bill</span>
            </Link>
          }
        />

        <DataTable<BillSummaryRecord>
          ariaLabel="Issued bills table"
          toolbar={
            <div className="space-y-3">
              <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
                <div className="soft-recessed rounded-full flex items-center gap-2.5 px-4 h-11 lg:w-[320px] focus-within:ring-2 focus-within:ring-primary/25 transition-shadow">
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
                    id="billing-search"
                    name="billingSearch"
                    type="search"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setCurrentPage(1);
                    }}
                    placeholder="Search Billing ID or item..."
                    aria-label="Search Billing ID or item"
                    className="w-full bg-transparent text-[14px] text-on-surface placeholder:text-on-surface-variant/75 focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="w-full sm:w-[200px]">
                    {isMounted ? (
                      <Select<FilterSelectOption, false>
                        instanceId="billing-filter-table"
                        inputId="billing-filter-table"
                        isSearchable
                        aria-label="Filter by Table"
                        value={
                          selectedTableId
                            ? (tableFilterOptions.find(
                                (o) => o.value === selectedTableId
                              ) ?? null)
                            : tableFilterOptions[0]
                        }
                        options={tableFilterOptions}
                        onChange={(opt) => {
                          updateFilterParams(
                            opt?.value ?? null,
                            selectedAttenderId
                          );
                        }}
                        placeholder="Loading table..."
                        styles={filterSelectStyles}
                      />
                    ) : (
                      <div className="soft-recessed rounded-full h-11 px-4 flex items-center text-[13px] text-on-surface-variant/75">
                        All Tables
                      </div>
                    )}
                  </div>

                  <div className="w-full sm:w-[200px]">
                    {isMounted ? (
                      <Select<FilterSelectOption, false>
                        instanceId="billing-filter-attender"
                        inputId="billing-filter-attender"
                        isSearchable
                        aria-label="Filter by Attender"
                        value={
                          selectedAttenderId
                            ? (attenderFilterOptions.find(
                                (o) => o.value === selectedAttenderId
                              ) ?? null)
                            : attenderFilterOptions[0]
                        }
                        options={attenderFilterOptions}
                        onChange={(opt) => {
                          updateFilterParams(
                            selectedTableId,
                            opt?.value ?? null
                          );
                        }}
                        placeholder="Loading attender..."
                        styles={filterSelectStyles}
                      />
                    ) : (
                      <div className="soft-recessed rounded-full h-11 px-4 flex items-center text-[13px] text-on-surface-variant/75">
                        All Attenders
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          }
          headers={headers}
          rows={paginatedBills}
          getRowKey={(row) => row.id}
          loading={loading}
          emptyState={
            <p className="text-[14px] text-on-surface-variant">
              No bills found.{" "}
              <Link
                href="/billing/new"
                className="font-semibold text-primary hover:underline"
              >
                Create your first bill
              </Link>
              .
            </p>
          }
          pagination={{
            currentPage: safePage,
            totalPages,
            totalItems: bills.length,
            pageSize: ITEMS_PER_PAGE,
            itemLabel: "bill",
            onPageChange: setCurrentPage,
          }}
        />

        <ConfirmModal
          open={Boolean(deletingBill)}
          title="Delete Bill?"
          description={
            deletingBill
              ? `Are you sure you want to delete "${deletingBill.billCode}"? This action cannot be undone.`
              : ""
          }
          confirmLabel="Delete Bill"
          cancelLabel="Cancel"
          loading={isDeleting}
          variant="danger"
          onConfirm={handleConfirmDelete}
          onCancel={() => {
            if (!isDeleting) setDeletingBill(null);
          }}
        />
      </div>

      {printingBill ? (
        <ThermalReceipt
          restaurant={liveRestaurant}
          billCode={printingBill.billCode}
          createdAt={printingBill.createdAt}
          tableName={printingBill.tableName}
          attenderName={printingBill.attenderName}
          items={printingBill.items}
          totalItems={printingBill.totalItems}
          totalAmount={printingBill.totalAmount}
        />
      ) : null}
    </>
  );
}
