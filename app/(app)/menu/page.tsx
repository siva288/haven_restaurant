import type { Metadata } from "next";
import { AllMenusClient } from "@/components/menu/AllMenusClient";
import { getRestaurantProfile } from "@/lib/settings";

export async function generateMetadata(): Promise<Metadata> {
  const profile = await getRestaurantProfile();
  return { title: profile.restaurantName };
}

export default function AllMenusPage() {
  return <AllMenusClient />;
}
