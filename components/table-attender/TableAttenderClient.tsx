"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { NamedOption } from "@/components/billing/types";
import { NameEntryModal } from "@/components/table-attender/NameEntryModal";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { DataTable, type DataTableHeader } from "@/components/ui/DataTable";
import { PageHeader } from "@/components/ui/PageHeader";
import { SoftButton } from "@/components/ui/SoftButton";
import { useToast } from "@/components/ui/Toaster";

type EntityKind = "table" | "attender";

const ITEMS_PER_PAGE = 5;

interface ModalState {
  kind: EntityKind;
  editing: NamedOption | null;
}

interface DeleteState {
  kind: EntityKind;
  record: NamedOption;
}

function formatCreatedDate(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function TableAttenderClient() {
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<EntityKind>("table");
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const [tables, setTables] = useState<NamedOption[]>([]);
  const [attenders, setAttenders] = useState<NamedOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  const [modalState, setModalState] = useState<ModalState | null>(null);
  const [deleteState, setDeleteState] = useState<DeleteState | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function loadAll() {
      try {
        const [tablesRes, attendersRes] = await Promise.all([
          fetch("/api/tables", { cache: "no-store" }),
          fetch("/api/attenders", { cache: "no-store" }),
        ]);

        if (tablesRes.ok) {
          const data = await tablesRes.json().catch(() => null);
          if (!cancelled && Array.isArray(data?.tables)) {
            setTables(data.tables);
          }
        }
        if (attendersRes.ok) {
          const data = await attendersRes.json().catch(() => null);
          if (!cancelled && Array.isArray(data?.attenders)) {
            setAttenders(data.attenders);
          }
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    loadAll();
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  async function handleConfirmDelete() {
    if (!deleteState) return;
    setIsDeleting(true);
    try {
      const endpoint =
        deleteState.kind === "table"
          ? `/api/tables/${deleteState.record.id}`
          : `/api/attenders/${deleteState.record.id}`;
      const response = await fetch(endpoint, { method: "DELETE" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        showToast({
          variant: "error",
          title: "Delete Failed",
          description:
            typeof data.error === "string"
              ? data.error
              : "Unable to delete record.",
        });
        return;
      }

      showToast({
        variant: "success",
        title: deleteState.kind === "table" ? "Table Deleted" : "Attender Deleted",
        description: `${deleteState.record.name} has been removed.`,
      });
      setDeleteState(null);
      setRefreshKey((k) => k + 1);
    } catch {
      showToast({
        variant: "error",
        title: "Connection Error",
        description: "Unable to delete record right now.",
      });
    } finally {
      setIsDeleting(false);
    }
  }

  const activeRecords = useMemo(() => {
    const source = activeTab === "table" ? tables : attenders;
    const q = search.trim().toLowerCase();
    if (!q) return source;
    return source.filter((item) => item.name.toLowerCase().includes(q));
  }, [activeTab, tables, attenders, search]);

  const totalPages = Math.max(1, Math.ceil(activeRecords.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedRecords = activeRecords.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );

  const queryParam = activeTab === "table" ? "tableId" : "attenderId";
  const headers: DataTableHeader<NamedOption>[] = [
    {
      key: "name",
      label: activeTab === "table" ? "Table Details" : "Attender Name",
      render: (row) => (
        <span className="font-semibold text-[15px] text-on-surface">
          {row.name}
        </span>
      ),
    },
    {
      key: "createdAt",
      label: "Added On",
      cellClassName:
        "whitespace-nowrap font-mono tabular-nums text-[13px] text-on-surface-variant",
      render: (row) => formatCreatedDate(row.createdAt),
    },
    {
      key: "actions",
      label: "Actions",
      align: "right",
      cellClassName: "whitespace-nowrap",
      render: (row) => (
        <div className="inline-flex items-center gap-2">
          <Link
            href={`/billing?${queryParam}=${row.id}`}
            className="soft-extruded rounded-full px-3.5 h-9 inline-flex items-center gap-1.5 text-[12px] font-semibold text-primary hover:bg-[var(--surface-container-low)] active:shadow-[var(--soft-shadow-recessed)] transition-all"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-3.5 h-3.5"
            >
              <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
              <path d="M8 7h8" />
              <path d="M8 11h8" />
            </svg>
            <span>View Bill</span>
          </Link>

          <button
            type="button"
            onClick={() => setModalState({ kind: activeTab, editing: row })}
            aria-label={`Edit ${row.name}`}
            title={`Edit ${row.name}`}
            className="w-9 h-9 rounded-full soft-extruded inline-flex items-center justify-center text-on-surface hover:text-primary active:shadow-[var(--soft-shadow-recessed)] transition-all cursor-pointer"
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
              <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
              <path d="m15 5 4 4" />
            </svg>
          </button>

          <button
            type="button"
            onClick={() => setDeleteState({ kind: activeTab, record: row })}
            aria-label={`Delete ${row.name}`}
            title={`Delete ${row.name}`}
            className="w-9 h-9 rounded-full soft-extruded inline-flex items-center justify-center text-error hover:bg-error-container/60 active:shadow-[var(--soft-shadow-recessed)] transition-all cursor-pointer"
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

  function handleTabChange(nextTab: EntityKind) {
    setActiveTab(nextTab);
    setSearch("");
    setCurrentPage(1);
  }

  return (
    <>
      <PageHeader
        title="Table & Attender"
        subtitle="Configure dining tables and service attenders, and inspect their bills."
        actions={
          <div
            role="tablist"
            aria-label="Table & Attender sections"
            className="soft-recessed rounded-full p-1 flex items-center gap-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "table"}
              onClick={() => handleTabChange("table")}
              className={`rounded-full px-5 h-9 flex items-center gap-2 text-[13px] font-semibold transition-all duration-150 cursor-pointer ${activeTab === "table"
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
                <path d="M3 7h18" />
                <path d="M5 7v12" />
                <path d="M19 7v12" />
                <path d="M8 12h8" />
              </svg>
              <span>Tables</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "attender"}
              onClick={() => handleTabChange("attender")}
              className={`rounded-full px-5 h-9 flex items-center gap-2 text-[13px] font-semibold transition-all duration-150 cursor-pointer ${activeTab === "attender"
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
              <span>Attenders</span>
            </button>
          </div>
        }
      />

      <DataTable<NamedOption>
        ariaLabel={activeTab === "table" ? "Tables list" : "Attenders list"}
        toolbar={
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
            <div className="soft-recessed rounded-full flex items-center gap-2.5 px-4 h-11 sm:w-[320px] focus-within:ring-2 focus-within:ring-primary/25 transition-shadow">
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
                id="table-attender-search"
                name="tableAttenderSearch"
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder={
                  activeTab === "table"
                    ? "Filter table details..."
                    : "Filter attender name..."
                }
                aria-label={
                  activeTab === "table"
                    ? "Filter table details"
                    : "Filter attender name"
                }
                className="w-full bg-transparent text-[14px] text-on-surface placeholder:text-on-surface-variant/75 focus:outline-none"
              />
            </div>

            <SoftButton
              variant="primary"
              onClick={() => setModalState({ kind: activeTab, editing: null })}
              className="!h-10 !px-5"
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
              {activeTab === "table" ? "Add Table" : "Add Attender"}
            </SoftButton>
          </div>
        }
        headers={headers}
        rows={paginatedRecords}
        getRowKey={(row) => row.id}
        loading={loading}
        emptyState={
          <p className="text-[14px] text-on-surface-variant">
            {activeTab === "table"
              ? 'No tables added yet. Click "Add Table" to create one.'
              : 'No attenders added yet. Click "Add Attender" to create one.'}
          </p>
        }
        pagination={{
          currentPage: safePage,
          totalPages,
          totalItems: activeRecords.length,
          pageSize: ITEMS_PER_PAGE,
          itemLabel: activeTab === "table" ? "table" : "attender",
          onPageChange: setCurrentPage,
        }}
      />

      {modalState ? (
        <NameEntryModal
          key={`${modalState.kind}-${modalState.editing?.id ?? "new"}`}
          isOpen
          title={
            modalState.editing
              ? modalState.kind === "table"
                ? "Edit Table"
                : "Edit Attender"
              : modalState.kind === "table"
                ? "Add Table"
                : "Add Attender"
          }
          fieldLabel={
            modalState.kind === "table" ? "Table Details" : "Attender Name"
          }
          placeholder={
            modalState.kind === "table"
              ? "e.g. T-01 or Patio Table 4"
              : "e.g. Marco R."
          }
          submitLabel={modalState.editing ? "Save Changes" : "Save"}
          endpoint={
            modalState.kind === "table"
              ? modalState.editing
                ? `/api/tables/${modalState.editing.id}`
                : "/api/tables"
              : modalState.editing
                ? `/api/attenders/${modalState.editing.id}`
                : "/api/attenders"
          }
          method={modalState.editing ? "PATCH" : "POST"}
          initialValue={modalState.editing?.name ?? ""}
          onClose={() => setModalState(null)}
          onSaved={() => setRefreshKey((k) => k + 1)}
        />
      ) : null}

      <ConfirmModal
        open={Boolean(deleteState)}
        title={
          deleteState?.kind === "table" ? "Delete Table" : "Delete Attender"
        }
        description={
          deleteState
            ? `Are you sure you want to delete "${deleteState.record.name}"? Existing bills will remain saved.`
            : ""
        }
        confirmLabel="Delete"
        cancelLabel="Cancel"
        loading={isDeleting}
        variant="danger"
        onCancel={() => {
          if (!isDeleting) setDeleteState(null);
        }}
        onConfirm={handleConfirmDelete}
      />
    </>
  );
}
