import type { Metadata } from "next";
import { AddMenuForm } from "@/components/menu/AddMenuForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { getRestaurantProfile } from "@/lib/settings";

export async function generateMetadata(): Promise<Metadata> {
  const profile = await getRestaurantProfile();
  return { title: profile.restaurantName };
}

export default function AddMenuPage() {
  return (
    <>
      <PageHeader
        title="Add Menu Item"
        subtitle="Create a new dish and publish it to dining room POS tablets and guest QR menus."
        backHref="/menu"
        backLabel="Back to All Menus"
      />

      <AddMenuForm />
    </>
  );
}
