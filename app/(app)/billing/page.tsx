import type { Metadata } from "next";
import { Suspense } from "react";
import { BillingListClient } from "@/components/billing/BillingListClient";
import { getFullRestaurantSettings, getRestaurantProfile } from "@/lib/settings";

export async function generateMetadata(): Promise<Metadata> {
  const profile = await getRestaurantProfile();
  return { title: profile.restaurantName };
}

export default async function BillingPage() {
  const restaurant = await getFullRestaurantSettings();
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <div className="w-full h-[68px] rounded-[28px] sm:rounded-full soft-extruded opacity-75 animate-pulse" />
          <div className="h-96 w-full soft-extruded rounded-[32px] opacity-70 animate-pulse" />
        </div>
      }
    >
      <BillingListClient restaurant={restaurant} />
    </Suspense>
  );
}
