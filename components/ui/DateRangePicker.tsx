"use client";

import { useEffect, useRef, useState } from "react";
import { DayPicker, type DateRange } from "react-day-picker";

interface DateRangePickerProps {
  fromDate: string;
  toDate: string;
  onChange: (from: string, to: string) => void;
  size?: "sm" | "md";
  align?: "left" | "right";
  ariaLabel?: string;
}

function parseYmd(ymd: string): Date | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return undefined;
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function formatYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDisplayDate(ymd: string): string {
  const d = parseYmd(ymd);
  if (!d) return "—";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function DateRangePicker({
  fromDate,
  toDate,
  onChange,
  size = "md",
  align = "left",
  ariaLabel = "Select date range",
}: DateRangePickerProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const selectedRange: DateRange = {
    from: parseYmd(fromDate),
    to: parseYmd(toDate),
  };

  useEffect(() => {
    if (!open) return;

    function handleMouseDown(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
      }
    }

    window.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  function handleSelect(range: DateRange | undefined) {
    if (!range?.from) return;
    const nextFrom = formatYmd(range.from);
    const nextTo = range.to ? formatYmd(range.to) : nextFrom;
    onChange(nextFrom, nextTo);
  }

  function handleSelectToday() {
    const today = formatYmd(new Date());
    onChange(today, today);
    setOpen(false);
  }

  function handleSelectThisMonth() {
    const now = new Date();
    const first = formatYmd(new Date(now.getFullYear(), now.getMonth(), 1));
    const today = formatYmd(now);
    onChange(first, today);
    setOpen(false);
  }

  const heightClass = size === "sm" ? "h-9 px-3.5 text-[12px]" : "h-11 px-4 text-[13px]";

  return (
    <div ref={containerRef} className="relative inline-block">
      <button
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`soft-recessed rounded-full flex items-center gap-2 font-mono tabular-nums font-medium text-on-surface hover:text-primary focus:outline-none focus:ring-2 focus:ring-primary/25 transition-all cursor-pointer ${heightClass}`}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="w-3.5 h-3.5 text-primary shrink-0"
        >
          <rect width="18" height="18" x="3" y="4" rx="2" />
          <path d="M16 2v4" />
          <path d="M8 2v4" />
          <path d="M3 10h18" />
        </svg>
        <span className="whitespace-nowrap">
          {formatDisplayDate(fromDate)} – {formatDisplayDate(toDate)}
        </span>
      </button>

      {open ? (
        <div
          className={`absolute top-full mt-2 z-50 soft-extruded rounded-[24px] p-4 bg-surface w-[310px] ${
            align === "right" ? "right-0" : "left-0"
          }`}
        >
          <DayPicker
            mode="range"
            selected={selectedRange}
            onSelect={handleSelect}
            defaultMonth={selectedRange.from ?? new Date()}
            showOutsideDays
            classNames={{
              root: "w-full select-none",
              months: "w-full",
              month: "w-full relative",
              month_caption:
                "flex items-center justify-center h-9 mb-2 font-serif text-[20px] text-on-surface",
              caption_label: "font-serif text-[20px] font-normal",
              nav: "flex items-center justify-between absolute top-0 left-0 right-0 h-9 pointer-events-none",
              button_previous:
                "pointer-events-auto w-8 h-8 rounded-full soft-extruded flex items-center justify-center text-on-surface hover:text-primary active:shadow-[var(--soft-shadow-recessed)] transition-all cursor-pointer",
              button_next:
                "pointer-events-auto w-8 h-8 rounded-full soft-extruded flex items-center justify-center text-on-surface hover:text-primary active:shadow-[var(--soft-shadow-recessed)] transition-all cursor-pointer",
              chevron: "w-4 h-4 fill-current",
              month_grid: "w-full border-collapse",
              weekdays: "grid grid-cols-7 mb-1",
              weekday:
                "text-center text-[11px] font-semibold uppercase tracking-[0.06em] text-on-surface-variant py-1",
              weeks: "space-y-1",
              week: "grid grid-cols-7",
              day: "flex items-center justify-center p-0.5 text-center",
              day_button:
                "w-9 h-9 rounded-full font-mono tabular-nums text-[12px] font-medium flex items-center justify-center hover:bg-[#DEE6F5] transition-colors cursor-pointer",
              selected: "text-on-primary",
              range_start:
                "[&>button]:bg-primary [&>button]:text-on-primary [&>button]:hover:bg-primary-container [&>button]:font-semibold",
              range_end:
                "[&>button]:bg-primary [&>button]:text-on-primary [&>button]:hover:bg-primary-container [&>button]:font-semibold",
              range_middle:
                "[&>button]:bg-[#FCDBD4]/75 [&>button]:text-on-surface [&>button]:hover:bg-[#FCDBD4]",
              today: "[&>button]:ring-1 [&>button]:ring-primary/50 [&>button]:font-bold",
              outside: "opacity-35",
              disabled: "opacity-25 pointer-events-none",
            }}
          />

          <div className="mt-3 pt-3 border-t border-outline-variant/40 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleSelectToday}
                className="soft-extruded rounded-full px-3 h-7 text-[11px] font-semibold text-on-surface-variant hover:text-primary cursor-pointer"
              >
                Today
              </button>
              <button
                type="button"
                onClick={handleSelectThisMonth}
                className="soft-extruded rounded-full px-3 h-7 text-[11px] font-semibold text-on-surface-variant hover:text-primary cursor-pointer"
              >
                This Month
              </button>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="soft-button-primary rounded-full px-3.5 h-7 text-[11px] font-semibold cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
