"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Select, { type StylesConfig } from "react-select";
import type { MenuCategory } from "@/components/menu/CategorySelect";
import { SoftButton } from "@/components/ui/SoftButton";
import { useToast } from "@/components/ui/Toaster";

interface CategoryOption {
  value: number;
  label: string;
}

const categorySelectStyles: StylesConfig<CategoryOption, false> = {
  control: (base, state) => ({
    ...base,
    minHeight: "44px",
    borderRadius: "9999px",
    border: "none",
    backgroundColor: "var(--surface-container-low)",
    boxShadow: state.isFocused
      ? "var(--soft-shadow-recessed), 0 0 0 2px rgba(151, 43, 21, 0.22)"
      : "var(--soft-shadow-recessed)",
    paddingLeft: "6px",
    paddingRight: "6px",
    fontSize: "14px",
    color: "var(--on-surface)",
    cursor: "pointer",
  }),
  valueContainer: (base) => ({ ...base, padding: "2px 8px" }),
  input: (base) => ({ ...base, color: "var(--on-surface)", fontSize: "14px" }),
  placeholder: (base) => ({
    ...base,
    color: "rgba(87, 95, 106, 0.75)",
    fontSize: "14px",
  }),
  indicatorSeparator: () => ({ display: "none" }),
  dropdownIndicator: (base) => ({
    ...base,
    color: "var(--outline)",
    padding: "4px",
  }),
  menu: (base) => ({
    ...base,
    marginTop: "8px",
    borderRadius: "20px",
    border: "none",
    backgroundColor: "var(--surface)",
    boxShadow: "var(--soft-shadow-extruded)",
    padding: "6px",
    zIndex: 60,
  }),
  menuList: (base) => ({ ...base, padding: "2px", maxHeight: "200px" }),
  option: (base, state) => ({
    ...base,
    borderRadius: "14px",
    padding: "8px 12px",
    fontSize: "14px",
    backgroundColor: state.isSelected
      ? "var(--primary-container)"
      : state.isFocused
        ? "#DEE6F5"
        : "transparent",
    color: state.isSelected ? "var(--on-primary)" : "var(--on-surface)",
    cursor: "pointer",
  }),
};

export interface MenuItemRecord {
  id: number;
  categoryId: number;
  categoryName: string;
  name: string;
  priceCents: number;
  description: string | null;
  isAvailable: boolean;
}

interface EditMenuItemModalProps {
  item: MenuItemRecord;
  categories: MenuCategory[];
  onClose: () => void;
  onUpdated: (updated: MenuItemRecord) => void;
}

export function EditMenuItemModal({
  item,
  categories,
  onClose,
  onUpdated,
}: EditMenuItemModalProps) {
  const { showToast } = useToast();
  const [name, setName] = useState(item.name);
  const [categoryId, setCategoryId] = useState<number>(item.categoryId);
  const [price, setPrice] = useState((item.priceCents / 100).toFixed(2));
  const [description, setDescription] = useState(item.description ?? "");
  const [isAvailable, setIsAvailable] = useState(item.isAvailable);
  const [saving, setSaving] = useState(false);

  const categoryOptions: CategoryOption[] = useMemo(
    () => categories.map((cat) => ({ value: cat.id, label: cat.name })),
    [categories]
  );

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !saving) {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [saving, onClose]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmedName = name.trim();
    const numericPrice = Number(price);

    if (!trimmedName) {
      showToast({
        variant: "error",
        title: "Dish Name Required",
        description: "Please enter a name for the dish.",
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

    setSaving(true);
    try {
      const response = await fetch(`/api/menu/items/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          categoryId,
          price: numericPrice,
          description: description.trim(),
          isAvailable,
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
              : "Unable to update menu item.",
        });
        return;
      }

      showToast({
        variant: "success",
        title: "Dish Updated",
        description: `"${data.item.name}" has been updated.`,
      });
      onUpdated(data.item);
      onClose();
    } catch {
      showToast({
        variant: "error",
        title: "Connection Error",
        description: "Unable to update dish right now.",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-item-modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/25"
    >
      <div className="w-full max-w-[520px] soft-extruded rounded-[28px] p-7 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="edit-item-modal-title"
              className="text-[20px] font-semibold leading-[26px] text-on-surface"
            >
              Edit Menu Item
            </h2>
            <p className="mt-1 text-[13px] leading-[18px] text-on-surface-variant">
              Update dish details, pricing, or availability.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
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
              htmlFor="edit-dish-name"
              className="block text-[14px] font-semibold text-on-surface mb-1.5"
            >
              Dish Name
            </label>
            <div className="soft-recessed rounded-full flex items-center px-4 h-11">
              <input
                id="edit-dish-name"
                type="text"
                maxLength={150}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-transparent text-[14px] text-on-surface focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="edit-dish-category"
                className="block text-[14px] font-semibold text-on-surface mb-1.5"
              >
                Category
              </label>
              <Select<CategoryOption, false>
                instanceId="edit-dish-category"
                inputId="edit-dish-category"
                isSearchable
                value={
                  categoryOptions.find((opt) => opt.value === categoryId) ??
                  null
                }
                options={categoryOptions}
                onChange={(opt) => {
                  if (opt) setCategoryId(opt.value);
                }}
                placeholder="Search category..."
                noOptionsMessage={() => "No categories found."}
                styles={categorySelectStyles}
              />
            </div>

            <div>
              <label
                htmlFor="edit-dish-price"
                className="block text-[14px] font-semibold text-on-surface mb-1.5"
              >
                Price (INR)
              </label>
              <div className="soft-recessed rounded-full flex items-center gap-2 px-4 h-11">
                <span className="font-mono text-[14px] text-on-surface-variant">
                  ₹
                </span>
                <input
                  id="edit-dish-price"
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full bg-transparent font-mono tabular-nums text-[14px] text-on-surface focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="edit-dish-description"
              className="block text-[14px] font-semibold text-on-surface mb-1.5"
            >
              Description
            </label>
            <div className="soft-recessed rounded-[18px] p-3.5">
              <textarea
                id="edit-dish-description"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-transparent text-[14px] leading-[20px] text-on-surface focus:outline-none resize-y"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <div>
              <span
                id="edit-availability-label"
                className="block text-[14px] font-semibold text-on-surface"
              >
                Available for Service
              </span>
              <span className="block text-[12px] text-on-surface-variant">
                {isAvailable
                  ? "Visible on POS tablets and guest QR menus"
                  : "Hidden from active ordering"}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <span
                className={`text-[12px] font-semibold ${
                  isAvailable
                    ? "text-[var(--secondary)]"
                    : "text-on-surface-variant"
                }`}
              >
                {isAvailable ? "Available" : "Unavailable"}
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={isAvailable}
                aria-labelledby="edit-availability-label"
                onClick={() => setIsAvailable((prev) => !prev)}
                className={`relative w-12 h-7 rounded-full p-1 transition-colors duration-150 cursor-pointer soft-recessed ${
                  isAvailable ? "!bg-[var(--secondary-container)]" : ""
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full transition-transform duration-150 ${
                    isAvailable
                      ? "translate-x-5 bg-[var(--secondary)] shadow-sm"
                      : "translate-x-0 soft-extruded"
                  }`}
                />
              </button>
            </div>
          </div>

          <div className="pt-4 flex items-center justify-end gap-3">
            <SoftButton
              variant="secondary"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </SoftButton>
            <SoftButton
              type="submit"
              variant="primary"
              loading={saving}
              loadingText="Saving..."
            >
              Save Changes
            </SoftButton>
          </div>
        </form>
      </div>
    </div>
  );
}
