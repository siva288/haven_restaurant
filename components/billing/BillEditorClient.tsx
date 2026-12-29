"use client";

import { useRouter } from "next/navigation";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Select, {
  type SelectInstance,
  type StylesConfig,
} from "react-select";
import { ThermalReceipt } from "@/components/billing/ThermalReceipt";
import {
  formatInr,
  formatReceiptDate,
  type BillDetail,
  type BillLineItem,
  type BillOption,
  type NamedOption,
} from "@/components/billing/types";
import { DataTable, type DataTableHeader } from "@/components/ui/DataTable";
import { PageHeader } from "@/components/ui/PageHeader";
import { SoftButton } from "@/components/ui/SoftButton";
import { useToast } from "@/components/ui/Toaster";
import type { FullRestaurantSettings } from "@/lib/settings";

interface MenuItemOptionData {
  id: number;
  name: string;
  priceCents: number;
  isAvailable: boolean;
}

interface MenuSelectOption {
  value: number;
  label: string;
  item: MenuItemOptionData;
}

interface EntitySelectOption {
  value: number | null;
  label: string;
}

const entitySelectStyles: StylesConfig<EntitySelectOption, false> = {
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
  indicatorSeparator: () => ({ display: "none" }),
  dropdownIndicator: (base) => ({
    ...base,
    color: "var(--outline)",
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
  menuList: (base) => ({ ...base, padding: "2px", maxHeight: "220px" }),
  option: (base, state) => ({
    ...base,
    borderRadius: "14px",
    padding: "9px 12px",
    fontSize: "14px",
    backgroundColor: state.isFocused ? "#DEE6F5" : "transparent",
    color: "var(--on-surface)",
    cursor: "pointer",
  }),
};

interface BillSelectOption {
  value: number;
  label: string;
  billCode: string;
  totalAmount?: number;
  isNew: boolean;
}

interface BillEditorClientProps {
  restaurant: FullRestaurantSettings;
  initialBill?: BillDetail;
  nextBillCode?: string;
  existingBills?: BillOption[];
}

const billSelectStyles: StylesConfig<BillSelectOption, false> = {
  control: (base, state) => ({
    ...base,
    minHeight: "38px",
    borderRadius: "9999px",
    border: "none",
    backgroundColor: "var(--surface)",
    boxShadow: state.isFocused
      ? "var(--soft-shadow-extruded), 0 0 0 2px rgba(151, 43, 21, 0.22)"
      : "var(--soft-shadow-extruded)",
    paddingLeft: "6px",
    paddingRight: "6px",
    fontFamily: "var(--font-mono), monospace",
    fontSize: "14px",
    fontWeight: 600,
    color: "var(--on-surface)",
    cursor: "pointer",
  }),
  valueContainer: (base) => ({
    ...base,
    padding: "2px 6px",
  }),
  input: (base) => ({
    ...base,
    color: "var(--on-surface)",
    fontFamily: "var(--font-mono), monospace",
    fontSize: "14px",
  }),
  singleValue: (base) => ({
    ...base,
    color: "var(--on-surface)",
    fontFamily: "var(--font-mono), monospace",
    fontSize: "14px",
    fontWeight: 600,
  }),
  indicatorSeparator: () => ({
    display: "none",
  }),
  dropdownIndicator: (base) => ({
    ...base,
    padding: "4px",
    color: "var(--outline)",
    "&:hover": {
      color: "var(--on-surface)",
    },
  }),
  menu: (base) => ({
    ...base,
    marginTop: "8px",
    minWidth: "240px",
    right: 0,
    borderRadius: "20px",
    border: "none",
    backgroundColor: "var(--surface)",
    boxShadow: "var(--soft-shadow-extruded)",
    padding: "6px",
    zIndex: 40,
  }),
  menuList: (base) => ({
    ...base,
    padding: "2px",
    maxHeight: "240px",
  }),
  option: (base, state) => ({
    ...base,
    borderRadius: "14px",
    padding: "8px 12px",
    fontSize: "13px",
    backgroundColor: state.isSelected
      ? "var(--primary-container)"
      : state.isFocused
        ? "#DEE6F5"
        : "transparent",
    color: state.isSelected ? "var(--on-primary)" : "var(--on-surface)",
    cursor: "pointer",
  }),
};

const menuSelectStyles: StylesConfig<MenuSelectOption, false> = {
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
    maxHeight: "240px",
  }),
  option: (base, state) => ({
    ...base,
    borderRadius: "14px",
    padding: "9px 12px",
    fontSize: "14px",
    backgroundColor: state.isFocused ? "#DEE6F5" : "transparent",
    color: "var(--on-surface)",
    cursor: "pointer",
  }),
};

const DELETED_ENTITY_ID = -1;

function emptySubscribe() {
  return () => {};
}

function useIsMounted(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

export function BillEditorClient({
  restaurant,
  initialBill,
  nextBillCode = "BILL-1",
  existingBills = [],
}: BillEditorClientProps) {
  const isMounted = useIsMounted();
  const router = useRouter();
  const { showToast } = useToast();
  const isEdit = Boolean(initialBill);

  const [menuItems, setMenuItems] = useState<MenuItemOptionData[]>([]);
  const [tables, setTables] = useState<NamedOption[]>([]);
  const [attenders, setAttenders] = useState<NamedOption[]>([]);
  const [deletedTableName, setDeletedTableName] = useState<string | null>(
    initialBill && initialBill.tableId === null && initialBill.tableName
      ? initialBill.tableName
      : null
  );
  const [deletedAttenderName, setDeletedAttenderName] = useState<string | null>(
    initialBill && initialBill.attenderId === null && initialBill.attenderName
      ? initialBill.attenderName
      : null
  );
  const [selectedTableId, setSelectedTableId] = useState<number | null>(
    initialBill?.tableId ??
      (initialBill?.tableName ? DELETED_ENTITY_ID : null)
  );
  const [selectedAttenderId, setSelectedAttenderId] = useState<number | null>(
    initialBill?.attenderId ??
      (initialBill?.attenderName ? DELETED_ENTITY_ID : null)
  );
  const [liveRestaurant, setLiveRestaurant] =
    useState<FullRestaurantSettings>(restaurant);
  const [loadingMenu, setLoadingMenu] = useState(true);
  const [selectedOption, setSelectedOption] =
    useState<MenuSelectOption | null>(null);
  const [selectedQuantity, setSelectedQuantity] = useState("1");
  const [items, setItems] = useState<BillLineItem[]>(initialBill?.items ?? []);
  const [saving, setSaving] = useState(false);
  const [liveTime, setLiveTime] = useState<string | undefined>(undefined);
  const qtyInputRef = useRef<HTMLInputElement | null>(null);
  const menuSelectRef = useRef<SelectInstance<MenuSelectOption, false> | null>(
    null
  );

  useEffect(() => {
    if (initialBill?.createdAt) {
      return;
    }

    const immediate = setTimeout(() => {
      setLiveTime(new Date().toISOString());
    }, 0);
    const interval = setInterval(() => {
      setLiveTime(new Date().toISOString());
    }, 1000);

    return () => {
      clearTimeout(immediate);
      clearInterval(interval);
    };
  }, [initialBill?.createdAt]);

  const displayTime = initialBill?.createdAt ?? (isMounted ? liveTime : undefined);

  useEffect(() => {
    let cancelled = false;
    async function loadInitialData() {
      try {
        const [menuRes, settingsRes, tablesRes, attendersRes, billRes] =
          await Promise.all([
            fetch("/api/menu/items", { cache: "no-store" }),
            fetch("/api/settings", { cache: "no-store" }),
            fetch("/api/tables", { cache: "no-store" }),
            fetch("/api/attenders", { cache: "no-store" }),
            initialBill?.id
              ? fetch(`/api/bills/${initialBill.id}`, { cache: "no-store" })
              : Promise.resolve(null),
          ]);

        if (menuRes.ok) {
          const menuData = await menuRes.json().catch(() => null);
          if (!cancelled && Array.isArray(menuData?.items)) {
            setMenuItems(
              menuData.items.filter((it: MenuItemOptionData) => it.isAvailable)
            );
          }
        }

        if (settingsRes.ok) {
          const settingsData = await settingsRes.json().catch(() => null);
          if (!cancelled && settingsData?.settings) {
            setLiveRestaurant(settingsData.settings);
          }
        }

        if (tablesRes.ok) {
          const tablesData = await tablesRes.json().catch(() => null);
          if (!cancelled && Array.isArray(tablesData?.tables)) {
            setTables(tablesData.tables);
          }
        }

        if (attendersRes.ok) {
          const attendersData = await attendersRes.json().catch(() => null);
          if (!cancelled && Array.isArray(attendersData?.attenders)) {
            setAttenders(attendersData.attenders);
          }
        }

        if (billRes && billRes.ok) {
          const billData = await billRes.json().catch(() => null);
          if (!cancelled && billData?.bill) {
            const nextTableId: number | null = billData.bill.tableId ?? null;
            const nextTableName: string | null = billData.bill.tableName ?? null;
            const nextAttenderId: number | null =
              billData.bill.attenderId ?? null;
            const nextAttenderName: string | null =
              billData.bill.attenderName ?? null;

            setItems(
              Array.isArray(billData.bill.items) ? billData.bill.items : []
            );
            setDeletedTableName(
              nextTableId === null && nextTableName ? nextTableName : null
            );
            setSelectedTableId(
              nextTableId ?? (nextTableName ? DELETED_ENTITY_ID : null)
            );
            setDeletedAttenderName(
              nextAttenderId === null && nextAttenderName
                ? nextAttenderName
                : null
            );
            setSelectedAttenderId(
              nextAttenderId ?? (nextAttenderName ? DELETED_ENTITY_ID : null)
            );
          }
        }
      } finally {
        if (!cancelled) {
          setLoadingMenu(false);
        }
      }
    }
    loadInitialData();
    return () => {
      cancelled = true;
      setItems(initialBill?.items ?? []);
      setSelectedOption(null);
      setSelectedQuantity("1");
    };
  }, [initialBill]);

  const billSelectOptions: BillSelectOption[] = useMemo(
    () => [
      {
        value: 0,
        label: nextBillCode,
        billCode: nextBillCode,
        isNew: true,
      },
      ...existingBills.map((bill) => ({
        value: bill.id,
        label: bill.billCode,
        billCode: bill.billCode,
        totalAmount: bill.totalAmount,
        isNew: false,
      })),
    ],
    [existingBills, nextBillCode]
  );

  const selectedBillOption: BillSelectOption = useMemo(() => {
    if (initialBill) {
      return (
        billSelectOptions.find((opt) => opt.value === initialBill.id) ?? {
          value: initialBill.id,
          label: initialBill.billCode,
          billCode: initialBill.billCode,
          totalAmount: initialBill.totalAmount,
          isNew: false,
        }
      );
    }
    return billSelectOptions[0];
  }, [billSelectOptions, initialBill]);

  function handleSelectBill(option: BillSelectOption | null) {
    if (!option || option.value === 0) {
      if (isEdit) {
        router.push("/billing/new");
        router.refresh();
      }
      return;
    }
    if (option.value !== initialBill?.id) {
      router.push(`/billing/${option.value}`);
      router.refresh();
    }
  }

  const tableOptions: EntitySelectOption[] = useMemo(
    () => [
      { value: null, label: "No Table Selected" },
      ...(deletedTableName
        ? [{ value: DELETED_ENTITY_ID, label: `${deletedTableName} (Deleted)` }]
        : []),
      ...tables.map((t) => ({ value: t.id, label: t.name })),
    ],
    [tables, deletedTableName]
  );

  const attenderOptions: EntitySelectOption[] = useMemo(
    () => [
      { value: null, label: "No Attender Selected" },
      ...(deletedAttenderName
        ? [
            {
              value: DELETED_ENTITY_ID,
              label: `${deletedAttenderName} (Deleted)`,
            },
          ]
        : []),
      ...attenders.map((a) => ({ value: a.id, label: a.name })),
    ],
    [attenders, deletedAttenderName]
  );

  const selectedTableName = useMemo(() => {
    if (selectedTableId === DELETED_ENTITY_ID) return deletedTableName;
    if (selectedTableId === null) return null;
    return (
      tables.find((t) => t.id === selectedTableId)?.name ??
      initialBill?.tableName ??
      null
    );
  }, [tables, selectedTableId, deletedTableName, initialBill?.tableName]);

  const selectedAttenderName = useMemo(() => {
    if (selectedAttenderId === DELETED_ENTITY_ID) return deletedAttenderName;
    if (selectedAttenderId === null) return null;
    return (
      attenders.find((a) => a.id === selectedAttenderId)?.name ??
      initialBill?.attenderName ??
      null
    );
  }, [
    attenders,
    selectedAttenderId,
    deletedAttenderName,
    initialBill?.attenderName,
  ]);

  const menuOptions: MenuSelectOption[] = useMemo(
    () =>
      menuItems.map((item) => ({
        value: item.id,
        label: `${item.name} — ${formatInr(item.priceCents / 100)}`,
        item,
      })),
    [menuItems]
  );

  const totalItems = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const totalAmount = useMemo(
    () =>
      Number(items.reduce((sum, item) => sum + item.amount, 0).toFixed(2)),
    [items]
  );

  function handleSelectMenuItem(option: MenuSelectOption | null) {
    setSelectedOption(option);
    if (option) {
      requestAnimationFrame(() => {
        qtyInputRef.current?.focus();
        qtyInputRef.current?.select();
      });
    }
  }

  function handleAddSelectedItem() {
    if (!selectedOption) {
      showToast({
        variant: "error",
        title: "Select Menu Item",
        description: "Please choose a dish before adding to the bill.",
      });
      return;
    }

    const parsedQty = Number(selectedQuantity);
    const qtyToAdd =
      Number.isInteger(parsedQty) && parsedQty > 0 ? parsedQty : 1;
    const unitAmount = Number((selectedOption.item.priceCents / 100).toFixed(2));

    setItems((prev) => {
      const existingIndex = prev.findIndex(
        (line) => line.menuItemId === selectedOption.item.id
      );
      if (existingIndex !== -1) {
        return prev.map((line, idx) => {
          if (idx !== existingIndex) return line;
          const nextQty = line.quantity + qtyToAdd;
          return {
            ...line,
            quantity: nextQty,
            amount: Number((nextQty * line.unitAmount).toFixed(2)),
          };
        });
      }

      return [
        ...prev,
        {
          menuItemId: selectedOption.item.id,
          itemName: selectedOption.item.name,
          unitAmount,
          quantity: qtyToAdd,
          amount: Number((qtyToAdd * unitAmount).toFixed(2)),
        },
      ];
    });
    setSelectedOption(null);
    setSelectedQuantity("1");
    requestAnimationFrame(() => {
      menuSelectRef.current?.focus();
    });
  }

  function handleUpdateQuantity(index: number, delta: number) {
    setItems((prev) =>
      prev
        .map((line, idx) => {
          if (idx !== index) return line;
          const nextQty = line.quantity + delta;
          if (nextQty <= 0) return null;
          return {
            ...line,
            quantity: nextQty,
            amount: Number((nextQty * line.unitAmount).toFixed(2)),
          };
        })
        .filter((line): line is BillLineItem => line !== null)
    );
  }

  function handleRemoveItem(index: number) {
    setItems((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleSaveBill() {
    if (items.length === 0) {
      showToast({
        variant: "error",
        title: "No Items Selected",
        description: "Please add at least one menu item to the bill.",
      });
      return;
    }

    setSaving(true);
    try {
      const url = isEdit
        ? `/api/bills/${initialBill!.id}`
        : "/api/bills";
      const response = await fetch(url, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tableId:
            selectedTableId === DELETED_ENTITY_ID ? null : selectedTableId,
          attenderId:
            selectedAttenderId === DELETED_ENTITY_ID
              ? null
              : selectedAttenderId,
          preserveDeletedTable:
            isEdit && selectedTableId === DELETED_ENTITY_ID,
          preserveDeletedAttender:
            isEdit && selectedAttenderId === DELETED_ENTITY_ID,
          items: items.map((line) => ({
            menuItemId: line.menuItemId,
            itemName: line.itemName,
            unitAmount: line.unitAmount,
            quantity: line.quantity,
          })),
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
              : "Unable to save bill.",
        });
        return;
      }

      showToast({
        variant: "success",
        title: isEdit ? "Bill Updated" : "Bill Created",
        description: isEdit
          ? `${initialBill!.billCode} updated (${formatInr(totalAmount)}).`
          : `${data.bill.billCode} created (${formatInr(totalAmount)}).`,
      });

      window.print();

      if (isEdit) {
        router.refresh();
        router.push("/billing/new");
      } else {
        setItems([]);
        setSelectedOption(null);
        setSelectedQuantity("1");
        setSelectedTableId(null);
        setSelectedAttenderId(null);
        router.refresh();
        requestAnimationFrame(() => {
          menuSelectRef.current?.focus();
        });
      }
    } catch {
      showToast({
        variant: "error",
        title: "Connection Error",
        description: "Unable to save bill right now.",
      });
    } finally {
      setSaving(false);
    }
  }

  const itemHeaders: DataTableHeader<BillLineItem>[] = [
    {
      key: "itemName",
      label: "Item Name",
      render: (row) => (
        <span className="font-semibold text-[15px] text-on-surface">
          {row.itemName}
        </span>
      ),
    },
    {
      key: "quantity",
      label: "Quantity",
      align: "center",
      render: (row, idx) => (
        <div className="inline-flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleUpdateQuantity(idx, -1)}
            aria-label={`Decrease quantity of ${row.itemName}`}
            className="w-7 h-7 rounded-full soft-extruded flex items-center justify-center text-on-surface hover:text-primary cursor-pointer font-semibold"
          >
            −
          </button>
          <span className="w-6 text-center font-mono tabular-nums text-[14px] font-semibold">
            {row.quantity}
          </span>
          <button
            type="button"
            onClick={() => handleUpdateQuantity(idx, 1)}
            aria-label={`Increase quantity of ${row.itemName}`}
            className="w-7 h-7 rounded-full soft-extruded flex items-center justify-center text-on-surface hover:text-primary cursor-pointer font-semibold"
          >
            +
          </button>
        </div>
      ),
    },
    {
      key: "unitAmount",
      label: "Rate",
      align: "right",
      cellClassName:
        "whitespace-nowrap font-mono tabular-nums text-[14px] text-on-surface",
      render: (row) => formatInr(row.unitAmount),
    },
    {
      key: "amount",
      label: "Total Amount",
      align: "right",
      cellClassName:
        "whitespace-nowrap font-mono tabular-nums text-[14px] font-semibold text-primary",
      render: (row) => formatInr(row.amount),
    },
    {
      key: "actions",
      label: "Actions",
      align: "right",
      cellClassName: "whitespace-nowrap",
      render: (row, idx) => (
        <button
          type="button"
          onClick={() => handleRemoveItem(idx)}
          aria-label={`Remove ${row.itemName}`}
          title={`Remove ${row.itemName}`}
          className="w-9 h-9 rounded-full soft-extruded inline-flex items-center justify-center text-error hover:bg-error-container/60 active:shadow-[var(--soft-shadow-recessed)] transition-all cursor-pointer"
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
      ),
    },
  ];

  return (
    <>
      <div className="print:hidden space-y-6">
        <PageHeader
          title={isEdit ? `Edit ${initialBill!.billCode}` : "Create Bill"}
          subtitle="Add menu items and print guest invoice"
          backHref="/billing"
          backLabel="Back to Billing"
          actions={
            <SoftButton
              variant="primary"
              loading={saving}
              loadingText="Saving..."
              onClick={handleSaveBill}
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
                  <polyline points="6 9 6 2 18 2 18 9" />
                  <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                  <rect width="12" height="8" x="6" y="14" />
                </svg>
              }
            >
              Print &amp; Save Bill
            </SoftButton>
          }
        />

        {/* Unified Invoice Card */}
        <div className="soft-extruded rounded-[32px] p-6 sm:p-8 space-y-6">
          {/* Restaurant Details Header */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-outline-variant/40">
            <div className="flex items-start gap-4">
              <div className="w-16 h-16 rounded-full soft-extruded flex items-center justify-center overflow-hidden shrink-0">
                {liveRestaurant.logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={liveRestaurant.logoUrl}
                    alt={liveRestaurant.restaurantName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 32 32"
                    fill="none"
                    className="w-8 h-8 text-primary"
                  >
                    <path
                      d="M16 26C16 18.5 11.5 12.5 6.5 9.5M16 26C16 18.5 20.5 12.5 25.5 9.5M16 26V7"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  </svg>
                )}
              </div>
              <div>
                <h2 className="font-serif text-[28px] leading-[32px] text-on-surface">
                  {liveRestaurant.restaurantName}
                </h2>
                {liveRestaurant.address ? (
                  <p className="mt-1 text-[13px] text-on-surface-variant">
                    {liveRestaurant.address}
                  </p>
                ) : null}
                <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-on-surface-variant font-mono">
                  {liveRestaurant.phone ? <span>{liveRestaurant.phone}</span> : null}
                  {liveRestaurant.email ? <span>{liveRestaurant.email}</span> : null}
                </div>
                {liveRestaurant.gstin ? (
                  <p className="mt-1 font-mono text-[12px] font-semibold text-on-surface">
                    GSTIN: {liveRestaurant.gstin}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="soft-recessed rounded-[20px] px-5 py-3 text-left sm:text-right shrink-0 sm:min-w-[230px]">
              <label
                htmlFor="bill-id-select"
                className="block text-[10px] font-semibold uppercase tracking-[0.08em] text-on-surface-variant mb-1.5"
              >
                Invoice
              </label>
              {isMounted ? (
                <Select<BillSelectOption, false>
                  instanceId="bill-id-select"
                  inputId="bill-id-select"
                  isSearchable
                  value={selectedBillOption}
                  options={billSelectOptions}
                  onChange={handleSelectBill}
                  noOptionsMessage={() => "No bills found."}
                  styles={billSelectStyles}
                  formatOptionLabel={(option, { context }) =>
                    context === "value" ? (
                      <span className="font-mono">{option.billCode}</span>
                    ) : (
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-mono font-semibold">
                          {option.billCode}
                        </span>
                        <span className="text-[11px] font-mono opacity-80">
                          {option.isNew
                            ? "New Bill"
                            : formatInr(option.totalAmount ?? 0)}
                        </span>
                      </div>
                    )
                  }
                />
              ) : (
                <div className="soft-extruded rounded-full h-[38px] px-3 flex items-center font-mono text-[14px] font-semibold text-on-surface">
                  {selectedBillOption.billCode}
                </div>
              )}
              <p className="mt-1.5 font-mono text-[11px] text-on-surface-variant">
                {displayTime ? formatReceiptDate(displayTime) : "—"}
              </p>
            </div>
          </div>

          {/* Table & Attender Selection */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="bill-table-select"
                className="block text-[13px] font-semibold text-on-surface mb-2"
              >
                Table (Optional)
              </label>
              {isMounted ? (
                <Select<EntitySelectOption, false>
                  instanceId="bill-table-select"
                  inputId="bill-table-select"
                  isSearchable
                  value={
                    tableOptions.find((o) => o.value === selectedTableId) ??
                    tableOptions[0]
                  }
                  options={tableOptions}
                  onChange={(opt) => setSelectedTableId(opt?.value ?? null)}
                  styles={entitySelectStyles}
                />
              ) : (
                <div className="soft-recessed rounded-full h-12 px-4 flex items-center text-[14px] text-on-surface-variant/75">
                  No Table Selected
                </div>
              )}
            </div>

            <div>
              <label
                htmlFor="bill-attender-select"
                className="block text-[13px] font-semibold text-on-surface mb-2"
              >
                Attender (Optional)
              </label>
              {isMounted ? (
                <Select<EntitySelectOption, false>
                  instanceId="bill-attender-select"
                  inputId="bill-attender-select"
                  isSearchable
                  value={
                    attenderOptions.find(
                      (o) => o.value === selectedAttenderId
                    ) ?? attenderOptions[0]
                  }
                  options={attenderOptions}
                  onChange={(opt) => setSelectedAttenderId(opt?.value ?? null)}
                  styles={entitySelectStyles}
                />
              ) : (
                <div className="soft-recessed rounded-full h-12 px-4 flex items-center text-[14px] text-on-surface-variant/75">
                  No Attender Selected
                </div>
              )}
            </div>
          </div>

          {/* Searchable Menu Item + Quantity + Add Item Row */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
            <div className="sm:col-span-7">
              <label
                htmlFor="bill-menu-item-select"
                className="block text-[13px] font-semibold text-on-surface mb-2"
              >
                Add Menu Item
              </label>
              {isMounted ? (
                <Select<MenuSelectOption, false>
                  ref={menuSelectRef}
                  instanceId="bill-menu-item-select"
                  inputId="bill-menu-item-select"
                  isSearchable
                  isClearable
                  isLoading={loadingMenu}
                  value={selectedOption}
                  options={menuOptions}
                  onChange={handleSelectMenuItem}
                  placeholder="Search dishes to add to bill..."
                  noOptionsMessage={() => "No available menu items found."}
                  styles={menuSelectStyles}
                />
              ) : (
                <div className="soft-recessed rounded-full h-12 px-4 flex items-center text-[14px] text-on-surface-variant/75">
                  Search dishes to add to bill...
                </div>
              )}
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="bill-item-qty"
                className="block text-[13px] font-semibold text-on-surface mb-2"
              >
                Quantity
              </label>
              <div className="soft-recessed rounded-full flex items-center px-5 h-12 focus-within:ring-2 focus-within:ring-primary/25">
                <input
                  ref={qtyInputRef}
                  id="bill-item-qty"
                  type="number"
                  min={1}
                  step={1}
                  value={selectedQuantity}
                  onChange={(e) => setSelectedQuantity(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddSelectedItem();
                    }
                  }}
                  className="w-full bg-transparent font-mono tabular-nums text-[14px] font-medium text-on-surface focus:outline-none"
                />
              </div>
            </div>

            <div className="sm:col-span-3">
              <SoftButton
                type="button"
                variant="primary"
                fullWidth
                disabled={!selectedOption}
                onClick={handleAddSelectedItem}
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
                Add Item
              </SoftButton>
            </div>
          </div>

          {/* Selected Items Table (Responsive via DataTable) */}
          <DataTable<BillLineItem>
            embedded
            ariaLabel="Selected bill items"
            headers={itemHeaders}
            rows={items}
            getRowKey={(row, idx) => `${row.menuItemId ?? "custom"}-${idx}`}
            emptyState={
              <p className="text-[14px] text-on-surface-variant">
                No items added yet. Use the search dropdown above to add dishes.
              </p>
            }
          />

          {/* Bill Summary Footer */}
          <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
            <p className="text-[13px] font-semibold uppercase tracking-[0.06em] text-on-surface-variant">
              Total Items:{" "}
              <span className="font-mono tabular-nums text-on-surface">
                {totalItems}
              </span>
            </p>

            <div className="soft-recessed rounded-[20px] px-6 py-3 flex items-center gap-5">
              <span className="text-[14px] font-semibold text-on-surface">
                Total Amount
              </span>
              <span className="font-mono tabular-nums text-[26px] leading-[32px] font-semibold text-primary">
                {formatInr(totalAmount)}
              </span>
            </div>
          </div>
        </div>
      </div>

      <ThermalReceipt
        restaurant={liveRestaurant}
        billCode={initialBill?.billCode ?? nextBillCode}
        createdAt={displayTime}
        tableName={selectedTableName}
        attenderName={selectedAttenderName}
        items={items}
        totalItems={totalItems}
        totalAmount={totalAmount}
      />
    </>
  );
}
