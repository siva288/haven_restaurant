"use client";

interface ExpenseRowActionsProps {
  label: string;
  onEdit: () => void;
  onDelete: () => void;
}

export function ExpenseRowActions({
  label,
  onEdit,
  onDelete,
}: ExpenseRowActionsProps) {
  return (
    <div className="flex items-center justify-end gap-2">
      <button
        type="button"
        onClick={onEdit}
        aria-label={`Edit ${label}`}
        title={`Edit ${label}`}
        className="w-9 h-9 rounded-full soft-extruded flex items-center justify-center text-on-surface-variant hover:text-primary active:shadow-[var(--soft-shadow-recessed)] transition-all cursor-pointer"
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
      </button>
      <button
        type="button"
        onClick={onDelete}
        aria-label={`Delete ${label}`}
        title={`Delete ${label}`}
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
  );
}
