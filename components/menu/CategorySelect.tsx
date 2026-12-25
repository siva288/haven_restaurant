"use client";

import Select, {
  components,
  type OptionProps,
  type StylesConfig,
} from "react-select";

export interface MenuCategory {
  id: number;
  name: string;
  slug: string;
}

interface CategoryOption {
  value: number;
  label: string;
  category: MenuCategory;
}

interface CategorySelectProps {
  categories: MenuCategory[];
  selectedId: number | null;
  onChange: (categoryId: number | null) => void;
  onEdit: (category: MenuCategory) => void;
  onDelete: (category: MenuCategory) => void;
}

export function CategorySelect({
  categories,
  selectedId,
  onChange,
  onEdit,
  onDelete,
}: CategorySelectProps) {
  const options: CategoryOption[] = categories.map((cat) => ({
    value: cat.id,
    label: cat.name,
    category: cat,
  }));

  const selectedOption =
    options.find((opt) => opt.value === selectedId) ?? null;

  const CustomOption = (props: OptionProps<CategoryOption, false>) => {
    const { data } = props;
    return (
      <components.Option {...props}>
        <div className="flex items-center justify-between gap-2 w-full">
          <span className="truncate font-medium">{data.label}</span>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              aria-label={`Edit ${data.label}`}
              title={`Edit ${data.label}`}
              onMouseDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onEdit(data.category);
              }}
              className="w-7 h-7 rounded-full flex items-center justify-center text-on-surface-variant hover:text-primary hover:bg-[#E7EEFC] transition-colors cursor-pointer"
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
              aria-label={`Delete ${data.label}`}
              title={`Delete ${data.label}`}
              onMouseDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onDelete(data.category);
              }}
              className="w-7 h-7 rounded-full flex items-center justify-center text-on-surface-variant hover:text-error hover:bg-error-container/70 transition-colors cursor-pointer"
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
      </components.Option>
    );
  };

  const customStyles: StylesConfig<CategoryOption, false> = {
    control: (base, state) => ({
      ...base,
      minHeight: "48px",
      borderRadius: "9999px",
      border: "none",
      backgroundColor: "var(--surface-container-low)",
      boxShadow: state.isFocused
        ? "var(--soft-shadow-recessed), 0 0 0 2px rgba(151, 43, 21, 0.22)"
        : "var(--soft-shadow-recessed)",
      paddingLeft: "8px",
      paddingRight: "8px",
      fontSize: "14px",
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
      fontSize: "14px",
    }),
    placeholder: (base) => ({
      ...base,
      color: "rgba(87, 95, 106, 0.75)",
      fontSize: "14px",
    }),
    singleValue: (base) => ({
      ...base,
      color: "var(--on-surface)",
      fontSize: "14px",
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
    clearIndicator: (base) => ({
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
      fontSize: "14px",
      backgroundColor: state.isSelected
        ? "#FCDBD4"
        : state.isFocused
          ? "#DEE6F5"
          : "transparent",
      color: state.isSelected ? "var(--primary)" : "var(--on-surface)",
      cursor: "pointer",
      "&:active": {
        backgroundColor: "#FCDBD4",
      },
    }),
    noOptionsMessage: (base) => ({
      ...base,
      fontSize: "13px",
      color: "var(--on-surface-variant)",
      padding: "12px",
    }),
  };

  return (
    <Select<CategoryOption, false>
      instanceId="menu-category-select"
      inputId="menu-category-input"
      options={options}
      value={selectedOption}
      onChange={(opt) => onChange(opt ? opt.value : null)}
      isSearchable
      isClearable
      placeholder="Search or select category..."
      noOptionsMessage={() => "No categories yet. Click + Add Category."}
      components={{ Option: CustomOption }}
      styles={customStyles}
    />
  );
}
