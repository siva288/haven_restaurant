"use client";

import { useEffect, useState, type FormEvent } from "react";
import { CategoryModal } from "@/components/menu/CategoryModal";
import { CategorySelect, type MenuCategory } from "@/components/menu/CategorySelect";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { SoftButton } from "@/components/ui/SoftButton";
import { useToast } from "@/components/ui/Toaster";

interface AddMenuFormProps {
  initialCategories?: MenuCategory[];
}

export function AddMenuForm({ initialCategories = [] }: AddMenuFormProps) {
  const { showToast } = useToast();

  const [categories, setCategories] =
    useState<MenuCategory[]>(initialCategories);
  const [dishName, setDishName] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(
    initialCategories[0]?.id ?? null
  );
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");
  const [isPublishing, setIsPublishing] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function loadCategories() {
      try {
        const response = await fetch("/api/menu/categories");
        if (!response.ok) return;
        const data = await response.json().catch(() => null);
        if (cancelled || !Array.isArray(data?.categories)) return;
        setCategories(data.categories);
        setSelectedCategoryId((prev) =>
          prev ?? data.categories[0]?.id ?? null
        );
      } catch {
        // Handled silently on mount; user can retry or add a category
      }
    }
    loadCategories();
    return () => {
      cancelled = true;
      setDishName("");
      setPrice("");
      setDescription("");
      setSelectedCategoryId(null);
    };
  }, []);

  // Category create/edit modal state
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<MenuCategory | null>(
    null
  );

  // Category delete confirmation modal state
  const [deletingCategory, setDeletingCategory] = useState<MenuCategory | null>(
    null
  );
  const [isDeletingCategory, setIsDeletingCategory] = useState(false);

  function handleReset() {
    setDishName("");
    setSelectedCategoryId(categories[0]?.id ?? null);
    setPrice("");
    setDescription("");
  }

  function handleCategorySaved(
    saved: MenuCategory,
    mode: "create" | "edit"
  ) {
    if (mode === "create") {
      setCategories((prev) =>
        [...prev, saved].sort((a, b) => a.name.localeCompare(b.name))
      );
      setSelectedCategoryId(saved.id);
    } else {
      setCategories((prev) =>
        prev
          .map((cat) => (cat.id === saved.id ? saved : cat))
          .sort((a, b) => a.name.localeCompare(b.name))
      );
    }
  }

  async function handleConfirmDeleteCategory() {
    if (!deletingCategory) return;
    setIsDeletingCategory(true);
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

      setCategories((prev) =>
        prev.filter((cat) => cat.id !== deletingCategory.id)
      );
      if (selectedCategoryId === deletingCategory.id) {
        setSelectedCategoryId(null);
      }

      showToast({
        variant: "success",
        title: "Category Deleted",
        description: `"${deletingCategory.name}" has been removed.`,
      });
      setDeletingCategory(null);
    } catch {
      showToast({
        variant: "error",
        title: "Connection Error",
        description: "Unable to delete category right now.",
      });
    } finally {
      setIsDeletingCategory(false);
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const trimmedName = dishName.trim();
    const numericPrice = Number(price);

    if (!trimmedName) {
      showToast({
        variant: "error",
        title: "Dish Name Required",
        description: "Please enter a name for the dish.",
      });
      return;
    }

    if (!selectedCategoryId) {
      showToast({
        variant: "error",
        title: "Category Required",
        description: "Please select or create a menu category.",
      });
      return;
    }

    if (!Number.isFinite(numericPrice) || numericPrice < 0.01) {
      showToast({
        variant: "error",
        title: "Invalid Price",
        description: "Please enter a valid price of at least ₹0.01.",
      });
      return;
    }

    if (numericPrice > 999999) {
      showToast({
        variant: "error",
        title: "Invalid Price",
        description: "Price cannot exceed ₹9,99,999.00.",
      });
      return;
    }

    setIsPublishing(true);
    try {
      const response = await fetch("/api/menu/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          categoryId: selectedCategoryId,
          price: numericPrice,
          description: description.trim(),
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        showToast({
          variant: "error",
          title: "Publish Failed",
          description:
            typeof data.error === "string"
              ? data.error
              : "Unable to publish menu item.",
        });
        return;
      }

      showToast({
        variant: "success",
        title: "Menu Item Published",
        description: `"${data.item.name}" is now live on the menu.`,
      });
      handleReset();
    } catch {
      showToast({
        variant: "error",
        title: "Connection Error",
        description: "Unable to reach the server. Please try again.",
      });
    } finally {
      setIsPublishing(false);
    }
  }

  return (
    <>
      <div className="w-full max-w-[740px] soft-extruded rounded-[32px] p-6 sm:p-9">
        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          <div>
            <label
              htmlFor="dish-name"
              className="block text-[14px] font-semibold leading-[20px] tracking-[0.1px] text-on-surface mb-2"
            >
              Dish Name
            </label>
            <div className="soft-recessed rounded-full flex items-center px-5 h-12 focus-within:ring-2 focus-within:ring-primary/25 transition-shadow">
              <input
                id="dish-name"
                type="text"
                maxLength={150}
                value={dishName}
                onChange={(e) => setDishName(e.target.value)}
                placeholder="Wood-Fired Wild Salmon"
                className="w-full bg-transparent text-[14px] leading-[20px] text-on-surface placeholder:text-on-surface-variant/75 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="menu-category-input"
              className="block text-[14px] font-semibold leading-[20px] tracking-[0.1px] text-on-surface mb-2"
            >
              Menu Category
            </label>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="flex-1 min-w-0">
                <CategorySelect
                  categories={categories}
                  selectedId={selectedCategoryId}
                  onChange={setSelectedCategoryId}
                  onEdit={(cat) => {
                    setEditingCategory(cat);
                    setCategoryModalOpen(true);
                  }}
                  onDelete={(cat) => setDeletingCategory(cat)}
                />
              </div>

              <SoftButton
                variant="secondary"
                onClick={() => {
                  setEditingCategory(null);
                  setCategoryModalOpen(true);
                }}
                className="shrink-0"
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
                Add Category
              </SoftButton>
            </div>
          </div>

          <div>
            <label
              htmlFor="dish-price"
              className="block text-[14px] font-semibold leading-[20px] tracking-[0.1px] text-on-surface mb-2"
            >
              Price (INR)
            </label>
            <div className="soft-recessed rounded-full flex items-center gap-2.5 px-5 h-12 focus-within:ring-2 focus-within:ring-primary/25 transition-shadow">
              <span className="font-mono text-[14px] font-medium text-on-surface-variant select-none">
                ₹
              </span>
              <input
                id="dish-price"
                type="number"
                step="0.01"
                min="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="450.00"
                className="w-full bg-transparent font-mono tabular-nums text-[14px] font-medium leading-[20px] text-on-surface placeholder:text-on-surface-variant/75 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="dish-description"
              className="block text-[14px] font-semibold leading-[20px] tracking-[0.1px] text-on-surface mb-2"
            >
              Description
            </label>
            <div className="soft-recessed rounded-[20px] p-4 focus-within:ring-2 focus-within:ring-primary/25 transition-shadow">
              <textarea
                id="dish-description"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Herb-crusted Pacific salmon roasted over oak wood, served with charred lemon and grilled asparagus."
                className="w-full bg-transparent text-[14px] leading-[22px] text-on-surface placeholder:text-on-surface-variant/75 focus:outline-none resize-y"
              />
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-end gap-3">
            <SoftButton
              variant="secondary"
              onClick={handleReset}
              disabled={isPublishing}
            >
              Reset Form
            </SoftButton>

            <SoftButton
              type="submit"
              variant="primary"
              loading={isPublishing}
              loadingText="Publishing..."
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
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="17 8 12 3 7 8" />
                  <line x1="12" x2="12" y1="3" y2="15" />
                </svg>
              }
            >
              Publish Menu Item
            </SoftButton>
          </div>
        </form>
      </div>

      {categoryModalOpen ? (
        <CategoryModal
          key={editingCategory?.id ?? "new"}
          open={categoryModalOpen}
          editingCategory={editingCategory}
          categories={categories}
          onClose={() => {
            setCategoryModalOpen(false);
            setEditingCategory(null);
          }}
          onSaved={handleCategorySaved}
          onDeleted={(deletedId) => {
            setCategories((prev) =>
              prev.filter((cat) => cat.id !== deletedId)
            );
            if (selectedCategoryId === deletedId) {
              setSelectedCategoryId(null);
            }
          }}
        />
      ) : null}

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
        loading={isDeletingCategory}
        variant="danger"
        onConfirm={handleConfirmDeleteCategory}
        onCancel={() => {
          if (!isDeletingCategory) setDeletingCategory(null);
        }}
      />
    </>
  );
}
