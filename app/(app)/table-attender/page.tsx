import type { Metadata } from "next";
import { Suspense } from "react";
import { TableAttenderClient } from "@/components/table-attender/TableAttenderClient";
import { getRestaurantProfile } from "@/lib/settings";

export async function generateMetadata(): Promise<Metadata> {
  const profile = await getRestaurantProfile();
  return { title: profile.restaurantName };
}

export default function TableAttenderPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <div className="w-full h-[68px] rounded-[28px] sm:rounded-full soft-extruded opacity-75 animate-pulse" />
          <div className="h-96 w-full soft-extruded rounded-[32px] opacity-70 animate-pulse" />
        </div>
      }
    >
      <TableAttenderClient />
    </Suspense>
  );
}
