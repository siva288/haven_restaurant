"use client";

import { useState, type FormEvent } from "react";
import {
  formatInr,
  type GroceryExpenseRecord,
} from "@/components/expense/types";
import { SoftButton } from "@/components/ui/SoftButton";
import { useToast } from "@/components/ui/Toaster";

interface GroceryExpenseModalProps {
  editingRecord: GroceryExpenseRecord | null;
  onClose: () => void;
  onSaved: (isEdit: boolean) => void;
}

function toInputDate(isoString?: string): string {
  const d = isoString ? new Date(isoString) : new Date();
  if (Number.isNaN(d.getTime())) {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  }
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function GroceryExpenseModal({
  editingRecord,
  onClose,
  onSaved,
}: GroceryExpenseModalProps) {
  const { showToast } = useToast();
  const [itemName, setItemName] = useState(editingRecord?.itemName ?? "");
  const [amount, setAmount] = useState(
    editingRecord ? editingRecord.amount.toFixed(2) : ""
  );
  const [date, setDate] = useState(toInputDate(editingRecord?.createdAt));
  const [saving, setSaving] = useState(false);

  const isEdit = Boolean(editingRecord);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmedName = itemName.trim();
    const numericAmount = Number(amount);

    if (!trimmedName) {
      showToast({
        variant: "error",
        title: "Grocery Name Required",
        description: "Please enter the grocery item name.",
      });
      return;
    }

    if (!Number.isFinite(numericAmount) || numericAmount < 0.01) {
      showToast({
        variant: "error",
        title: "Invalid Amount",
        description: "Please enter a valid amount of at least ₹0.01.",
      });
      return;
    }

    if (numericAmount > 99999999) {
      showToast({
        variant: "error",
        title: "Invalid Amount",
        description: "Amount cannot exceed ₹9,99,99,999.00.",
      });
      return;
    }

    setSaving(true);
    try {
      const url = isEdit
        ? `/api/expenses/grocery/${editingRecord!.id}`
        : "/api/expenses/grocery";
      const response = await fetch(url, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemName: trimmedName,
          amount: numericAmount,
          date,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        showToast({
          variant: "error",
          title: isEdit ? "Update Failed" : "Save Failed",
          description:
            typeof data.error === "string"
              ? data.error
              : "Unable to save grocery expense.",
        });
        return;
      }

      showToast({
        variant: "success",
        title: isEdit ? "Grocery Updated" : "Grocery Added",
        description: `Recorded ${formatInr(numericAmount)} for ${trimmedName}.`,
      });
      onSaved(isEdit);
      onClose();
    } catch {
      showToast({
        variant: "error",
        title: "Connection Error",
        description: "Unable to save grocery expense right now.",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-grocery-modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/25"
    >
      <div className="w-full max-w-[440px] soft-extruded rounded-[28px] p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="add-grocery-modal-title"
              className="text-[20px] font-semibold leading-[26px] text-on-surface"
            >
              {isEdit ? "Edit Grocery Expense" : "Add Grocery Expense"}
            </h2>
            <p className="mt-1 text-[13px] leading-[18px] text-on-surface-variant">
              {isEdit
                ? "Update the grocery item name or amount."
                : "Record a daily grocery purchase for the kitchen."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => !saving && onClose()}
            disabled={saving}
            aria-label="Close modal"
            className="w-9 h-9 rounded-full soft-extruded flex items-center justify-center text-on-surface-variant hover:text-on-surface shrink-0 cursor-pointer disabled:opacity-50"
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
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="grocery-item-name"
              className="block text-[14px] font-semibold text-on-surface mb-2"
            >
              Grocery Name
            </label>
            <div className="soft-recessed rounded-full flex items-center px-4 h-12 focus-within:ring-2 focus-within:ring-primary/25">
              <input
                id="grocery-item-name"
                type="text"
                autoFocus
                maxLength={150}
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="e.g. Fresh Tomatoes (10kg)"
                className="w-full bg-transparent text-[14px] text-on-surface placeholder:text-on-surface-variant/75 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="grocery-amount"
              className="block text-[14px] font-semibold text-on-surface mb-2"
            >
              Amount (INR)
            </label>
            <div className="soft-recessed rounded-full flex items-center gap-2 px-4 h-12 focus-within:ring-2 focus-within:ring-primary/25">
              <span className="font-mono text-[14px] text-on-surface-variant">
                ₹
              </span>
              <input
                id="grocery-amount"
                type="number"
                step="0.01"
                min="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="1250.00"
                className="w-full bg-transparent font-mono tabular-nums text-[14px] text-on-surface placeholder:text-on-surface-variant/75 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="grocery-date"
              className="block text-[14px] font-semibold text-on-surface mb-2"
            >
              Date
            </label>
            <div className="soft-recessed rounded-full flex items-center px-4 h-12 focus-within:ring-2 focus-within:ring-primary/25">
              <input
                id="grocery-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-transparent font-mono tabular-nums text-[14px] text-on-surface focus:outline-none cursor-pointer"
              />
            </div>
          </div>

          <div className="pt-3 flex items-center justify-end gap-3">
            <SoftButton variant="secondary" onClick={onClose} disabled={saving}>
              Cancel
            </SoftButton>
            <SoftButton
              type="submit"
              variant="primary"
              loading={saving}
              loadingText="Saving..."
            >
              {isEdit ? "Save Changes" : "Save Grocery"}
            </SoftButton>
          </div>
        </form>
      </div>
    </div>
  );
}
