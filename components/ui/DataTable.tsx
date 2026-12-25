"use client";

import type { ReactNode } from "react";

export interface DataTableHeader<T extends object> {
  key: string;
  label: string;
  align?: "left" | "center" | "right";
  headerClassName?: string;
  cellClassName?: string;
  render?: (row: T, index: number) => ReactNode;
}

export interface DataTablePagination {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  itemLabel?: string;
  itemPluralLabel?: string;
  onPageChange: (page: number) => void;
}

export interface DataTableProps<T extends object> {
  headers: DataTableHeader<T>[];
  rows: T[];
  getRowKey: (row: T, index: number) => string | number;
  toolbar?: ReactNode;
  embedded?: boolean;
  loading?: boolean;
  loadingRowCount?: number;
  emptyState?: ReactNode;
  pagination?: DataTablePagination;
  ariaLabel?: string;
}

function getAlignmentClass(align?: "left" | "center" | "right"): string {
  if (align === "right") return "text-right";
  if (align === "center") return "text-center";
  return "text-left";
}

function getFallbackCellValue<T extends object>(row: T, key: string): ReactNode {
  const record = row as Record<string, unknown>;
  const value = record[key];
  if (value === null || value === undefined) return "—";
  return String(value);
}

function getVisiblePages(
  currentPage: number,
  totalPages: number
): (number | "ellipsis-left" | "ellipsis-right")[] {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1);
  }

  const pages: (number | "ellipsis-left" | "ellipsis-right")[] = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  if (start > 2) {
    pages.push("ellipsis-left");
  }

  for (let p = start; p <= end; p++) {
    pages.push(p);
  }

  if (end < totalPages - 1) {
    pages.push("ellipsis-right");
  }

  pages.push(totalPages);
  return pages;
}

/**
 * Reusable responsive BistroSoft table:
 * - Desktop (md+): standard table layout inside a raised Soft UI card.
 * - Mobile (<md): individual Soft UI cards per row with label-value pairs.
 */
export function DataTable<T extends object>({
  headers,
  rows,
  getRowKey,
  toolbar,
  embedded = false,
  loading = false,
  loadingRowCount = 3,
  emptyState,
  pagination,
  ariaLabel = "Data table",
}: DataTableProps<T>) {
  const startIndex = pagination
    ? (pagination.currentPage - 1) * pagination.pageSize
    : 0;
  const itemLabel = pagination?.itemLabel ?? "item";

  return (
    <section
      aria-label={ariaLabel}
      className={
        embedded
          ? ""
          : "soft-extruded rounded-[32px] px-4 sm:px-7 py-5"
      }
    >
      {toolbar ? (
        <div className="pb-5 mb-4 border-b border-outline-variant/40">
          {toolbar}
        </div>
      ) : null}
      {loading ? (
        <div className="space-y-3 py-4">
          {Array.from({ length: loadingRowCount }, (_, idx) => (
            <div
              key={idx}
              className="h-14 rounded-[18px] soft-recessed animate-pulse"
              style={{ opacity: Math.max(0.35, 0.65 - idx * 0.1) }}
            />
          ))}
        </div>
      ) : rows.length > 0 ? (
        <>
          {/* Desktop standard table layout */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-outline-variant/50 text-[11px] font-semibold tracking-[0.06em] uppercase text-on-surface-variant">
                  {headers.map((header) => (
                    <th
                      key={header.key}
                      className={`py-3 px-4 first:pl-0 last:pr-0 ${getAlignmentClass(
                        header.align
                      )} ${header.headerClassName ?? ""}`}
                    >
                      {header.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/40">
                {rows.map((row, rowIndex) => (
                  <tr key={getRowKey(row, rowIndex)} className="group">
                    {headers.map((header) => (
                      <td
                        key={header.key}
                        className={`py-4 px-4 first:pl-0 last:pr-0 ${getAlignmentClass(
                          header.align
                        )} ${header.cellClassName ?? ""}`}
                      >
                        {header.render
                          ? header.render(row, rowIndex)
                          : getFallbackCellValue(row, header.key)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile card layout with label-value pairs */}
          <div className="md:hidden space-y-3.5">
            {rows.map((row, rowIndex) => (
              <article
                key={getRowKey(row, rowIndex)}
                className="soft-recessed rounded-[20px] p-4 space-y-2.5"
              >
                {headers.map((header) => (
                  <div
                    key={header.key}
                    className="flex items-start justify-between gap-3"
                  >
                    <span className="text-[12px] font-semibold uppercase tracking-[0.04em] text-on-surface-variant shrink-0 pt-0.5">
                      {header.label}:
                    </span>
                    <div className="text-right text-[14px] text-on-surface min-w-0 flex justify-end">
                      {header.render
                        ? header.render(row, rowIndex)
                        : getFallbackCellValue(row, header.key)}
                    </div>
                  </div>
                ))}
              </article>
            ))}
          </div>
        </>
      ) : (
        <div className="soft-recessed rounded-[20px] px-5 py-8 text-center">
          {emptyState ?? (
            <p className="text-[14px] text-on-surface-variant">
              No records found.
            </p>
          )}
        </div>
      )}

      {!loading && pagination && pagination.totalItems > 0 ? (
        <div className="mt-5 pt-4 border-t border-outline-variant/40 flex flex-wrap items-center justify-between gap-4">
          <p className="text-[13px] text-on-surface-variant tabular-nums">
            Showing {startIndex + 1}–
            {Math.min(startIndex + pagination.pageSize, pagination.totalItems)}{" "}
            of {pagination.totalItems}{" "}
            {pagination.totalItems === 1
              ? itemLabel
              : (pagination.itemPluralLabel ??
                `${itemLabel}${/(s|sh|ch|x|z)$/i.test(itemLabel) ? "es" : "s"}`)}
          </p>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() =>
                pagination.onPageChange(Math.max(1, pagination.currentPage - 1))
              }
              disabled={pagination.currentPage <= 1}
              aria-label="Previous page"
              className="w-8 h-8 rounded-full soft-extruded flex items-center justify-center text-on-surface-variant hover:text-on-surface disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed shrink-0"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-3.5 h-3.5"
              >
                <path d="m15 18-6-6 6-6" />
              </svg>
            </button>

            {getVisiblePages(
              pagination.currentPage,
              pagination.totalPages
            ).map((entry) =>
              typeof entry === "string" ? (
                <span
                  key={entry}
                  aria-hidden="true"
                  className="px-1 text-[13px] font-semibold text-on-surface-variant select-none"
                >
                  …
                </span>
              ) : (
                <button
                  key={entry}
                  type="button"
                  onClick={() => pagination.onPageChange(entry)}
                  aria-current={
                    entry === pagination.currentPage ? "page" : undefined
                  }
                  className={`w-8 h-8 rounded-full text-[13px] font-semibold tabular-nums transition-all cursor-pointer shrink-0 ${
                    entry === pagination.currentPage
                      ? "soft-recessed text-primary"
                      : "soft-extruded text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  {entry}
                </button>
              )
            )}

            <button
              type="button"
              onClick={() =>
                pagination.onPageChange(
                  Math.min(pagination.totalPages, pagination.currentPage + 1)
                )
              }
              disabled={pagination.currentPage >= pagination.totalPages}
              aria-label="Next page"
              className="w-8 h-8 rounded-full soft-extruded flex items-center justify-center text-on-surface-variant hover:text-on-surface disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed shrink-0"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-3.5 h-3.5"
              >
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
