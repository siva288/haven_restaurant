import Link from "next/link";
import type { ReactNode } from "react";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  backHref?: string;
  backLabel?: string;
  actions?: ReactNode;
}

/**
 * Reusable BistroSoft pill page-title bar with optional back navigation for sub-pages.
 */
export function PageHeader({
  title,
  subtitle,
  backHref,
  backLabel = "Go back",
  actions,
}: PageHeaderProps) {
  return (
    <div className="soft-extruded rounded-[28px] sm:rounded-full px-5 sm:px-6 py-3.5 mb-6 flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-3.5 min-w-0">
        {backHref ? (
          <Link
            href={backHref}
            aria-label={backLabel}
            className="w-10 h-10 rounded-full soft-extruded flex items-center justify-center text-on-surface hover:text-primary active:shadow-[var(--soft-shadow-recessed)] transition-all shrink-0"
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
              <path d="m12 19-7-7 7-7" />
              <path d="M19 12H5" />
            </svg>
          </Link>
        ) : null}

        <div className="min-w-0">
          <h1 className="font-serif text-[26px] sm:text-[28px] leading-[32px] tracking-[-0.2px] text-on-surface font-normal truncate">
            {title}
          </h1>
          {subtitle ? (
            <p className="mt-0.5 text-[12px] sm:text-[13px] leading-[18px] text-on-surface-variant">
              {subtitle}
            </p>
          ) : null}
        </div>
      </div>

      {actions ? (
        <div className="flex flex-wrap items-center gap-3">{actions}</div>
      ) : null}
    </div>
  );
}
