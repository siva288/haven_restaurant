"use client";

import { useState, type FormEvent } from "react";
import { SoftButton } from "@/components/ui/SoftButton";
import { useToast } from "@/components/ui/Toaster";

interface NameEntryModalProps {
  isOpen: boolean;
  title: string;
  fieldLabel: string;
  placeholder: string;
  submitLabel: string;
  endpoint: string;
  method: "POST" | "PATCH";
  initialValue?: string;
  onClose: () => void;
  onSaved: () => void;
}

export function NameEntryModal({
  isOpen,
  title,
  fieldLabel,
  placeholder,
  submitLabel,
  endpoint,
  method,
  initialValue = "",
  onClose,
  onSaved,
}: NameEntryModalProps) {
  const { showToast } = useToast();
  const [name, setName] = useState(initialValue);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      showToast({
        variant: "error",
        title: "Missing Details",
        description: `Please enter ${fieldLabel.toLowerCase()}.`,
      });
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        showToast({
          variant: "error",
          title: "Save Failed",
          description:
            typeof data.error === "string"
              ? data.error
              : "Unable to save record.",
        });
        return;
      }

      showToast({
        variant: "success",
        title: method === "PATCH" ? "Updated" : "Added",
        description: `${trimmed} has been saved.`,
      });
      onSaved();
      onClose();
    } catch {
      showToast({
        variant: "error",
        title: "Connection Error",
        description: "Unable to reach the server.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="name-entry-modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#141C26]/40 p-4"
    >
      <div className="soft-extruded w-full max-w-[440px] rounded-[28px] p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h2
              id="name-entry-modal-title"
              className="font-serif text-[28px] leading-[34px] text-on-surface"
            >
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-9 h-9 rounded-full soft-extruded flex items-center justify-center text-on-surface-variant hover:text-on-surface cursor-pointer"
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

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label
              htmlFor="entity-name-input"
              className="block text-[13px] font-semibold text-on-surface mb-2"
            >
              {fieldLabel}
            </label>
            <div className="soft-recessed rounded-full px-5 h-12 flex items-center focus-within:ring-2 focus-within:ring-primary/25">
              <input
                id="entity-name-input"
                type="text"
                autoFocus
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={placeholder}
                className="w-full bg-transparent text-[14px] text-on-surface placeholder:text-on-surface-variant/65 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3">
            <SoftButton type="button" variant="secondary" onClick={onClose}>
              Cancel
            </SoftButton>
            <SoftButton
              type="submit"
              variant="primary"
              loading={submitting}
              loadingText="Saving..."
            >
              {submitLabel}
            </SoftButton>
          </div>
        </form>
      </div>
    </div>
  );
}
