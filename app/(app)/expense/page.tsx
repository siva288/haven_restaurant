import type { Metadata } from "next";
import { ExpenseClient } from "@/components/expense/ExpenseClient";
import { getRestaurantProfile } from "@/lib/settings";

export async function generateMetadata(): Promise<Metadata> {
  const profile = await getRestaurantProfile();
  return { title: profile.restaurantName };
}

export default function ExpensePage() {
  return <ExpenseClient />;
}
