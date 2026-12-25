"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import Select, { type StylesConfig } from "react-select";
import { CategoryModal } from "@/components/menu/CategoryModal";
import type { MenuCategory } from "@/components/menu/CategorySelect";
import {
  EditMenuItemModal,
  type MenuItemRecord,
} from "@/components/menu/EditMenuItemModal";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { DataTable, type DataTableHeader } from "@/components/ui/DataTable";
import { PageHeader } from "@/components/ui/PageHeader";
import { SoftButton } from "@/components/ui/SoftButton";
import { useToast } from "@/components/ui/Toaster";

interface AllMenusClientProps {
  initialItems?: MenuItemRecord[];
  initialCategories?: MenuCategory[];
}

const ITEMS_PER_PAGE = 5;

interface FilterCategoryOption {
  value: string;
  label: string;
}

const filterSelectStyles: StylesConfig<FilterCategoryOption, false> = {
  control: (base, state) => ({
    ...base,
    minHeight: "44px",
    borderRadius: "9999px",
    border: "none",
    backgroundColor: "var(--surface-container-low)",
    boxShadow: state.isFocused
      ? "var(--soft-shadow-recessed), 0 0 0 2px rgba(151, 43, 21, 0.22)"
      : "var(--soft-shadow-recessed)",
    paddingLeft: "8px",
    paddingRight: "6px",
    fontSize: "13px",
    fontWeight: 500,
    color: "var(--on-surface)",
    cursor: "pointer",
  }),
  valueContainer: (base) => ({
    ...base,
    padding: "2px 8px",
  }),
  input: (base) => ({
    ...base,
    color: "var(--on-surface)",
    fontSize: "13px",
  }),
  singleValue: (base) => ({
    ...base,
    color: "var(--on-surface)",
    fontSize: "13px",
    fontWeight: 500,
  }),
  indicatorSeparator: () => ({
    display: "none",
  }),
  dropdownIndicator: (base) => ({
    ...base,
    color: "var(--outline)",
    "&:hover": {
      color: "var(--on-surface)",
    },
  }),
  menu: (base) => ({
    ...base,
    marginTop: "8px",
    borderRadius: "20px",
    border: "none",
    backgroundColor: "var(--surface)",
    boxShadow: "var(--soft-shadow-extruded)",
    padding: "6px",
    zIndex: 30,
  }),
  menuList: (base) => ({
    ...base,
    padding: "2px",
    maxHeight: "220px",
  }),
  option: (base, state) => ({
    ...base,
    borderRadius: "14px",
    padding: "8px 12px",
    fontSize: "13px",
    fontWeight: 500,
    backgroundColor: state.isSelected
      ? "#FCDBD4"
      : state.isFocused
        ? "#DEE6F5"
        : "transparent",
    color: state.isSelected ? "var(--primary)" : "var(--on-surface)",
    cursor: "pointer",
  }),
};

export function AllMenusClient({
  initialItems = [],
  initialCategories = [],
}: AllMenusClientProps) {
  const { showToast } = useToast();

  const [items, setItems] = useState<MenuItemRecord[]>(initialItems);
  const [categories, setCategories] =
    useState<MenuCategory[]>(initialCategories);
  const [loadingData, setLoadingData] = useState(
    initialItems.length === 0 && initialCategories.length === 0
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);

  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItemRecord | null>(null);
  const [deletingItem, setDeletingItem] = useState<MenuItemRecord | null>(null);
  const [isDeletingItem, setIsDeletingItem] = useState(false);
  const [togglingItemId, setTogglingItemId] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function loadMenuData() {
      try {
        const [itemsRes, categoriesRes] = await Promise.all([
          fetch("/api/menu/items"),
          fetch("/api/menu/categories"),
        ]);

        const [itemsData, categoriesData] = await Promise.all([
          itemsRes.ok ? itemsRes.json().catch(() => null) : null,
          categoriesRes.ok ? categoriesRes.json().catch(() => null) : null,
        ]);

        if (cancelled) return;
        if (Array.isArray(itemsData?.items)) {
          setItems(itemsData.items);
        }
        if (Array.isArray(categoriesData?.categories)) {
          setCategories(categoriesData.categories);
        }
      } finally {
        if (!cancelled) {
          setLoadingData(false);
        }
      }
    }
    loadMenuData();
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const matchesCategory =
        selectedCategoryId === "all" ||
        item.categoryId === Number(selectedCategoryId);
      const matchesQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        (item.description ?? "").toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [items, searchQuery, selectedCategoryId]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredItems.length / ITEMS_PER_PAGE)
  );
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * ITEMS_PER_PAGE;
  const paginatedItems = filteredItems.slice(
    startIndex,
    startIndex + ITEMS_PER_PAGE
  );

  async function handleToggleAvailability(item: MenuItemRecord) {
    const nextAvailable = !item.isAvailable;
    setTogglingItemId(item.id);
    try {
      const response = await fetch(`/api/menu/items/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: item.name,
          categoryId: item.categoryId,
          price: item.priceCents / 100,
          description: item.description ?? "",
          isAvailable: nextAvailable,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        showToast({
          variant: "error",
          title: "Update Failed",
          description:
            typeof data.error === "string"
              ? data.error
              : "Unable to update dish availability.",
        });
        return;
      }

      setItems((prev) =>
        prev.map((it) => (it.id === item.id ? data.item : it))
      );
      showToast({
        variant: "success",
        title: nextAvailable ? "Dish Available" : "Dish Unavailable",
        description: `"${item.name}" marked as ${nextAvailable ? "available" : "unavailable"
          }.`,
      });
    } catch {
      showToast({
        variant: "error",
        title: "Connection Error",
        description: "Unable to update availability right now.",
      });
    } finally {
      setTogglingItemId(null);
    }
  }

  async function handleConfirmDeleteItem() {
    if (!deletingItem) return;
    setIsDeletingItem(true);
    try {
      const response = await fetch(`/api/menu/items/${deletingItem.id}`, {
        method: "DELETE",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        showToast({
          variant: "error",
          title: "Delete Failed",
          description:
            typeof data.error === "string"
              ? data.error
              : "Unable to delete menu item.",
        });
        return;
      }

      setItems((prev) => prev.filter((item) => item.id !== deletingItem.id));
      showToast({
        variant: "success",
        title: "Dish Deleted",
        description: `"${deletingItem.name}" has been removed.`,
      });
      setDeletingItem(null);
    } catch {
      showToast({
        variant: "error",
        title: "Connection Error",
        description: "Unable to delete menu item right now.",
      });
    } finally {
      setIsDeletingItem(false);
    }
  }

  const tableHeaders: DataTableHeader<MenuItemRecord>[] = [
    {
      key: "name",
      label: "Dish",
      cellClassName: "max-w-[380px]",
      render: (item) => (
        <div>
          <p className="text-[15px] font-semibold leading-[22px] text-on-surface">
            {item.name}
          </p>
          {item.description ? (
            <p className="mt-0.5 text-[13px] leading-[18px] text-on-surface-variant line-clamp-1">
              {item.description}
            </p>
          ) : null}
        </div>
      ),
    },
    {
      key: "categoryName",
      label: "Category",
      cellClassName: "whitespace-nowrap",
      render: (item) => (
        <span className="soft-extruded rounded-full px-3.5 py-1 text-[12px] font-medium text-on-surface">
          {item.categoryName}
        </span>
      ),
    },
    {
      key: "isAvailable",
      label: "Status",
      cellClassName: "whitespace-nowrap",
      render: (item) => (
        <span
          className={`rounded-full px-3.5 py-1 text-[12px] font-semibold ${
            item.isAvailable
              ? "bg-[var(--secondary-container)] text-[var(--on-secondary-container)]"
              : "bg-error-container text-on-error-container"
          }`}
        >
          {item.isAvailable ? "Available" : "Unavailable"}
        </span>
      ),
    },
    {
      key: "availableToggle",
      label: "Available",
      cellClassName: "whitespace-nowrap",
      render: (item) => (
        <button
          type="button"
          role="switch"
          aria-checked={item.isAvailable}
          aria-label={`Toggle availability for ${item.name}`}
          disabled={togglingItemId === item.id}
          onClick={() => handleToggleAvailability(item)}
          className={`relative w-11 h-6 rounded-full p-0.5 transition-colors duration-150 cursor-pointer disabled:opacity-60 soft-recessed ${
            item.isAvailable ? "!bg-[var(--secondary-container)]" : ""
          }`}
        >
          <span
            className={`block w-5 h-5 rounded-full transition-transform duration-150 ${
              item.isAvailable
                ? "translate-x-5 bg-[var(--secondary)] shadow-sm"
                : "translate-x-0 soft-extruded"
            }`}
          />
        </button>
      ),
    },
    {
      key: "priceCents",
      label: "Price",
      align: "right",
      cellClassName:
        "whitespace-nowrap font-mono tabular-nums text-[14px] font-medium text-on-surface",
      render: (item) => `₹${(item.priceCents / 100).toFixed(2)}`,
    },
    {
      key: "actions",
      label: "Actions",
      align: "right",
      cellClassName: "whitespace-nowrap",
      render: (item) => (
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => setEditingItem(item)}
            aria-label={`Edit ${item.name}`}
            title={`Edit ${item.name}`}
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
            onClick={() => setDeletingItem(item)}
            aria-label={`Delete ${item.name}`}
            title={`Delete ${item.name}`}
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
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="All Menus"
        subtitle="Browse, filter, and manage all dishes across your dining room categories."
        actions={
          <>
            <SoftButton
              variant="secondary"
              onClick={() => setCategoryModalOpen(true)}
              className="!h-10 !px-5"
              icon={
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
                  <path d="M12 10v6" />
                  <path d="M9 13h6" />
                  <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />
                </svg>
              }
            >
              Add Category
            </SoftButton>

            <Link
              href="/menu/add"
              className="soft-button-primary rounded-full h-10 px-5 flex items-center justify-center gap-2 text-[14px] font-semibold leading-[20px] tracking-[0.1px]"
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
                <path d="M12 5v14" />
                <path d="M5 12h14" />
              </svg>
              <span>Add Menu</span>
            </Link>
          </>
        }
      />

      <DataTable<MenuItemRecord>
        ariaLabel="Menu items table"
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
                id="menu-search"
                name="menuSearch"
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search dish name..."
                aria-label="Search dish name"
                className="w-full bg-transparent text-[14px] text-on-surface placeholder:text-on-surface-variant/75 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-3">
              <label
                htmlFor="filter-category"
                className="text-[13px] font-medium text-on-surface-variant shrink-0"
              >
                Category
              </label>
              <div className="min-w-[210px]">
                <Select<FilterCategoryOption, false>
                  instanceId="menu-filter-category-select"
                  inputId="filter-category"
                  isSearchable
                  options={[
                    { value: "all", label: "All Categories" },
                    ...categories.map((cat) => ({
                      value: String(cat.id),
                      label: cat.name,
                    })),
                  ]}
                  value={
                    selectedCategoryId === "all"
                      ? { value: "all", label: "All Categories" }
                      : (() => {
                          const found = categories.find(
                            (cat) => String(cat.id) === selectedCategoryId
                          );
                          return found
                            ? { value: String(found.id), label: found.name }
                            : { value: "all", label: "All Categories" };
                        })()
                  }
                  onChange={(opt) => {
                    setSelectedCategoryId(opt ? opt.value : "all");
                    setCurrentPage(1);
                  }}
                  styles={filterSelectStyles}
                />
              </div>
            </div>
          </div>
        }
        headers={tableHeaders}
        rows={paginatedItems}
        getRowKey={(item) => item.id}
        loading={loadingData}
        emptyState={
          <p className="text-[14px] text-on-surface-variant">
            {items.length === 0 ? (
              <>
                No menu dishes published yet.{" "}
                <Link
                  href="/menu/add"
                  className="font-semibold text-primary hover:underline"
                >
                  Add your first dish
                </Link>
                .
              </>
            ) : (
              "No dishes match your search or category filter."
            )}
          </p>
        }
        pagination={{
          currentPage: safePage,
          totalPages,
          totalItems: filteredItems.length,
          pageSize: ITEMS_PER_PAGE,
          itemLabel: "dish",
          itemPluralLabel: "dishes",
          onPageChange: setCurrentPage,
        }}
      />

      {categoryModalOpen ? (
        <CategoryModal
          open={categoryModalOpen}
          editingCategory={null}
          categories={categories}
          onClose={() => setCategoryModalOpen(false)}
          onSaved={(saved, mode) => {
            if (mode === "create") {
              setCategories((prev) =>
                [...prev, saved].sort((a, b) => a.name.localeCompare(b.name))
              );
            } else {
              setCategories((prev) =>
                prev
                  .map((cat) => (cat.id === saved.id ? saved : cat))
                  .sort((a, b) => a.name.localeCompare(b.name))
              );
              setItems((prev) =>
                prev.map((it) =>
                  it.categoryId === saved.id
                    ? { ...it, categoryName: saved.name }
                    : it
                )
              );
            }
          }}
          onDeleted={(deletedId) => {
            setCategories((prev) =>
              prev.filter((cat) => cat.id !== deletedId)
            );
            if (selectedCategoryId === String(deletedId)) {
              setSelectedCategoryId("all");
            }
          }}
        />
      ) : null}

      {editingItem ? (
        <EditMenuItemModal
          key={editingItem.id}
          item={editingItem}
          categories={categories}
          onClose={() => setEditingItem(null)}
          onUpdated={(updated) => {
            setItems((prev) =>
              prev.map((it) => (it.id === updated.id ? updated : it))
            );
          }}
        />
      ) : null}

      <ConfirmModal
        open={Boolean(deletingItem)}
        title="Delete Menu Item?"
        description={
          deletingItem
            ? `Are you sure you want to delete "${deletingItem.name}"? This action cannot be undone.`
            : ""
        }
        confirmLabel="Delete Dish"
        cancelLabel="Cancel"
        loading={isDeletingItem}
        variant="danger"
        onConfirm={handleConfirmDeleteItem}
        onCancel={() => {
          if (!isDeletingItem) setDeletingItem(null);
        }}
      />
    </>
  );
}
