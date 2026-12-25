"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";

export interface SoftButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean;
  loadingText?: string;
  icon?: ReactNode;
  fullWidth?: boolean;
  variant?: "primary" | "secondary";
}

/**
 * Tactile BistroSoft button with built-in loading spinner state.
 */
export function SoftButton({
  loading = false,
  loadingText,
  icon,
  fullWidth = false,
  variant = "primary",
  disabled,
  className = "",
  children,
  type = "button",
  ...props
}: SoftButtonProps) {
  const isDisabled = disabled || loading;

  const variantClasses =
    variant === "primary"
      ? "soft-button-primary"
      : "soft-extruded text-on-surface hover:bg-[var(--surface-container-low)] active:shadow-[var(--soft-shadow-recessed)]";

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={`rounded-full h-12 px-6 flex items-center justify-center gap-2.5 text-[14px] font-semibold leading-[20px] tracking-[0.1px] transition-all duration-150 cursor-pointer disabled:opacity-65 disabled:cursor-not-allowed ${
        fullWidth ? "w-full" : ""
      } ${variantClasses} ${className}`}
      {...props}
    >
      {loading ? (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          className="w-[18px] h-[18px] animate-spin shrink-0"
        >
          <circle
            cx="12"
            cy="12"
            r="9"
            stroke="currentColor"
            strokeWidth="2.25"
            strokeOpacity="0.28"
          />
          <path
            d="M21 12a9 9 0 0 0-9-9"
            stroke="currentColor"
            strokeWidth="2.25"
            strokeLinecap="round"
          />
        </svg>
      ) : icon ? (
        <span className="shrink-0 flex items-center justify-center">{icon}</span>
      ) : null}
      <span>{loading && loadingText ? loadingText : children}</span>
    </button>
  );
}
