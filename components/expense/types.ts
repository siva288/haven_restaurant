export type ExpenseTab = "staff" | "grocery";
export type StaffFilterMode = "month" | "range" | "all";
export type GroceryFilterMode = "range" | "all";

export interface StaffSalaryRecord {
  id: number;
  staffName: string;
  salary: number;
  createdAt: string;
}

export interface GroceryExpenseRecord {
  id: number;
  itemName: string;
  amount: number;
  createdAt: string;
}

export function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDate(isoString: string): string {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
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
