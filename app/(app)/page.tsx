import type { Metadata } from "next";
import { Suspense } from "react";
import { DashboardBillingSummary } from "@/components/dashboard/DashboardBillingSummary";
import { DashboardExpenseSummary } from "@/components/dashboard/DashboardExpenseSummary";
import { DashboardMenuOverview } from "@/components/dashboard/DashboardMenuOverview";
import { PageHeader } from "@/components/ui/PageHeader";
import { getRestaurantProfile } from "@/lib/settings";

export async function generateMetadata(): Promise<Metadata> {
  const profile = await getRestaurantProfile();
  return { title: profile.restaurantName };
}

export default function DashboardPage() {
  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle="Overview of your current restaurant menu count, billing revenue, and expenses."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-6">
          <DashboardBillingSummary />
        </div>

        <div className="lg:col-span-6">
          <Suspense
            fallback={
              <div className="h-full min-h-[240px] w-full soft-extruded rounded-[32px] opacity-70 animate-pulse" />
            }
          >
            <DashboardMenuOverview />
          </Suspense>
        </div>
      </div>

      <DashboardExpenseSummary />
    </>
  );
}
