import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { getCurrentStaffUser } from "@/lib/auth";
import { getRestaurantProfile } from "@/lib/settings";

async function AuthenticatedAppLayout({ children }: { children: ReactNode }) {
  const [user, profile] = await Promise.all([
    getCurrentStaffUser(),
    getRestaurantProfile(),
  ]);

  if (!user) {
    redirect("/login");
  }

  return (
    <AppShell
      userName={user.fullName}
      restaurantName={profile.restaurantName}
      logoUrl={profile.logoUrl}
    >
      {children}
    </AppShell>
  );
}

export default function AppGroupLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="relative min-h-screen w-full bg-surface overflow-hidden">
          <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-7 pt-5 pb-28">
            <div className="w-full h-[68px] rounded-[28px] sm:rounded-full soft-extruded opacity-75 animate-pulse mb-8" />
          </div>
        </div>
      }
    >
      <AuthenticatedAppLayout>{children}</AuthenticatedAppLayout>
    </Suspense>
  );
}
