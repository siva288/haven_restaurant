import type { Metadata } from "next";
import { SettingsClient } from "@/components/settings/SettingsClient";
import { PageHeader } from "@/components/ui/PageHeader";
import { getRestaurantProfile } from "@/lib/settings";

export async function generateMetadata(): Promise<Metadata> {
  const profile = await getRestaurantProfile();
  return { title: profile.restaurantName };
}

export default function SettingsPage() {
  return (
    <>
      <PageHeader
        title="Restaurant Settings"
        subtitle="Update your restaurant name, brand logo, and manager sign-in password."
      />

      <SettingsClient />
    </>
  );
}
