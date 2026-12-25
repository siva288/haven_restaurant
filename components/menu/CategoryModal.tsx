"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { MenuCategory } from "@/components/menu/CategorySelect";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { SoftButton } from "@/components/ui/SoftButton";
import { useToast } from "@/components/ui/Toaster";

interface CategoryModalProps {
  open: boolean;
  editingCategory: MenuCategory | null;
  categories?: MenuCategory[];
  onClose: () => void;
  onSaved: (category: MenuCategory, mode: "create" | "edit") => void;
  onDeleted?: (deletedId: number) => void;
}

export function CategoryModal({
  open,
  editingCategory,
  categories = [],
  onClose,
  onSaved,
  onDeleted,
}: CategoryModalProps) {
  const { showToast } = useToast();
  const [activeEditing, setActiveEditing] = useState<MenuCategory | null>(
    editingCategory
  );
  const [name, setName] = useState(editingCategory?.name ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [deletingCategory, setDeletingCategory] = useState<MenuCategory | null>(
    null
  );
  const [isDeleting, setIsDeleting] = useState(false);

  const isEdit = Boolean(activeEditing);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !submitting && !deletingCategory) {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, submitting, deletingCategory, onClose]);

  if (!open) return null;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      showToast({
        variant: "error",
        title: "Category Name Required",
        description: "Please enter a name for the menu category.",
      });
      return;
    }

    setSubmitting(true);
    try {
      const url = isEdit
        ? `/api/menu/categories/${activeEditing!.id}`
        : "/api/menu/categories";
      const method = isEdit ? "PATCH" : "POST";

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        showToast({
          variant: "error",
          title: isEdit ? "Update Failed" : "Create Failed",
          description:
            typeof data.error === "string"
              ? data.error
              : "Unable to save menu category.",
        });
        return;
      }

      showToast({
        variant: "success",
        title: isEdit ? "Category Updated" : "Category Created",
        description: `"${data.category.name}" is ready for menu items.`,
      });
      onSaved(data.category, isEdit ? "edit" : "create");
      if (isEdit) {
        setActiveEditing(null);
      }
      setName("");
    } catch {
      showToast({
        variant: "error",
        title: "Connection Error",
        description: "Unable to save category right now.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deletingCategory) return;
    setIsDeleting(true);
    try {
      const response = await fetch(
        `/api/menu/categories/${deletingCategory.id}`,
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
              : "Unable to delete category.",
        });
        return;
      }

      if (activeEditing?.id === deletingCategory.id) {
        setActiveEditing(null);
        setName("");
      }

      showToast({
        variant: "success",
        title: "Category Deleted",
        description: `"${deletingCategory.name}" has been removed.`,
      });
      onDeleted?.(deletingCategory.id);
      setDeletingCategory(null);
    } catch {
      showToast({
        variant: "error",
        title: "Connection Error",
        description: "Unable to delete category right now.",
      });
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="category-modal-title"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget && !submitting && !deletingCategory) {
            onClose();
          }
        }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/25"
      >
        <div className="w-full max-w-[460px] soft-extruded rounded-[28px] p-7 max-h-[90vh] flex flex-col">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2
                id="category-modal-title"
                className="text-[20px] font-semibold leading-[26px] text-on-surface"
              >
                {isEdit ? "Edit Menu Category" : "Add Menu Category"}
              </h2>
              <p className="mt-1 text-[13px] leading-[18px] text-on-surface-variant">
                {isEdit
                  ? "Rename this section across your restaurant menu."
                  : "Create a new section or manage existing categories."}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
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

          <form onSubmit={handleSubmit} noValidate className="mt-6">
            <label
              htmlFor="category-name-input"
              className="block text-[14px] font-semibold leading-[20px] tracking-[0.1px] text-on-surface mb-2"
            >
              Category Name
            </label>
            <div className="soft-recessed rounded-full flex items-center px-4 h-12 focus-within:ring-2 focus-within:ring-primary/25 transition-shadow">
              <input
                id="category-name-input"
                type="text"
                autoFocus
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Seasonal Specials"
                className="w-full bg-transparent text-[14px] leading-[20px] text-on-surface placeholder:text-on-surface-variant/75 focus:outline-none"
              />
            </div>

            <div className="mt-5 flex items-center justify-end gap-3">
              {isEdit ? (
                <SoftButton
                  variant="secondary"
                  onClick={() => {
                    setActiveEditing(null);
                    setName("");
                  }}
                  disabled={submitting}
                >
                  Cancel Edit
                </SoftButton>
              ) : (
                <SoftButton
                  variant="secondary"
                  onClick={onClose}
                  disabled={submitting}
                >
                  Cancel
                </SoftButton>
              )}
              <SoftButton
                type="submit"
                variant="primary"
                loading={submitting}
                loadingText={isEdit ? "Saving..." : "Creating..."}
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
                {isEdit ? "Save Changes" : "Save Category"}
              </SoftButton>
            </div>
          </form>

          {categories.length > 0 ? (
            <div className="mt-6 pt-5 border-t border-outline-variant/40 flex flex-col min-h-0">
              <div className="flex items-center justify-between mb-3">
                <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-on-surface-variant">
                  Added Categories ({categories.length})
                </p>
              </div>
              <div className="space-y-2 max-h-[210px] overflow-y-auto pr-1">
                {categories.map((cat) => (
                  <div
                    key={cat.id}
                    className={`soft-recessed rounded-[16px] px-4 py-2.5 flex items-center justify-between gap-2 ${
                      activeEditing?.id === cat.id
                        ? "ring-2 ring-primary/30"
                        : ""
                    }`}
                  >
                    <span className="text-[14px] font-medium text-on-surface truncate">
                      {cat.name}
                    </span>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveEditing(cat);
                          setName(cat.name);
                        }}
                        aria-label={`Edit ${cat.name}`}
                        title={`Edit ${cat.name}`}
                        className="w-8 h-8 rounded-full soft-extruded flex items-center justify-center text-on-surface-variant hover:text-primary active:shadow-[var(--soft-shadow-recessed)] transition-all cursor-pointer"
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
                          <path d="M12 20h9" />
                          <path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                        </svg>
                      </button>

                      <button
                        type="button"
                        onClick={() => setDeletingCategory(cat)}
                        aria-label={`Delete ${cat.name}`}
                        title={`Delete ${cat.name}`}
                        className="w-8 h-8 rounded-full soft-extruded flex items-center justify-center text-error hover:bg-error-container/60 active:shadow-[var(--soft-shadow-recessed)] transition-all cursor-pointer"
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
                          <path d="M3 6h18" />
                          <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                          <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                        </svg>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <ConfirmModal
        open={Boolean(deletingCategory)}
        title="Delete Menu Category?"
        description={
          deletingCategory
            ? `Are you sure you want to delete "${deletingCategory.name}"? This action cannot be undone.`
            : ""
        }
        confirmLabel="Delete Category"
        cancelLabel="Cancel"
        loading={isDeleting}
        variant="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!isDeleting) setDeletingCategory(null);
        }}
      />
    </>
  );
}
