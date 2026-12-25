export interface NamedOption {
  id: number;
  name: string;
  createdAt?: string;
}

export interface BillSummaryRecord {
  id: number;
  billCode: string;
  tableId?: number | null;
  tableName?: string | null;
  attenderId?: number | null;
  attenderName?: string | null;
  totalItems: number;
  totalAmount: number;
  createdAt: string;
}

export interface BillOption {
  id: number;
  billCode: string;
  totalAmount: number;
}

export interface BillLineItem {
  id?: number;
  menuItemId: number | null;
  categoryId?: number | null;
  categoryName?: string | null;
  itemName: string;
  unitAmount: number;
  quantity: number;
  amount: number;
}

export interface BillDetail extends BillSummaryRecord {
  items: BillLineItem[];
}

export function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatReceiptDate(isoString?: string): string {
  if (!isoString) return "—";
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function getDefaultDateRange(): { from: string; to: string } {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return {
    from: `${year}-${month}-01`,
    to: `${year}-${month}-${day}`,
  };
}
