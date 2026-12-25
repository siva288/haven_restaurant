import type { RowDataPacket } from "mysql2";
import { cacheTag } from "next/cache";
import { getPool } from "@/lib/db";

interface RestaurantProfileRow extends RowDataPacket {
  restaurant_name: string;
  logo_url: string | null;
}

export interface RestaurantProfile {
  restaurantName: string;
  logoUrl: string | null;
}

export interface FullRestaurantSettings extends RestaurantProfile {
  phone: string;
  email: string;
  gstin: string;
  address: string;
}

interface FullSettingsRow extends RowDataPacket {
  restaurant_name: string;
  logo_url: string | null;
  phone: string | null;
  email: string | null;
  gstin: string | null;
  address: string | null;
}

export async function getFullRestaurantSettings(): Promise<FullRestaurantSettings> {
  "use cache";
  cacheTag("restaurant-profile");

  try {
    const pool = getPool();
    const [rows] = await pool.execute<FullSettingsRow[]>(
      `SELECT restaurant_name, logo_url, phone, email, gstin, address
       FROM restaurant_settings
       WHERE id = 1
       LIMIT 1`
    );

    const row = rows[0];
    return {
      restaurantName: row?.restaurant_name || "Haven Restaurant",
      logoUrl: row?.logo_url ?? null,
      phone: row?.phone ?? "",
      email: row?.email ?? "",
      gstin: row?.gstin ?? "",
      address: row?.address ?? "",
    };
  } catch {
    return {
      restaurantName: "Haven Restaurant",
      logoUrl: null,
      phone: "",
      email: "",
      gstin: "",
      address: "",
    };
  }
}

export async function getRestaurantProfile(): Promise<RestaurantProfile> {
  "use cache";
  cacheTag("restaurant-profile");

  try {
    const pool = getPool();
    const [rows] = await pool.execute<RestaurantProfileRow[]>(
      `SELECT restaurant_name, logo_url
       FROM restaurant_settings
       WHERE id = 1
       LIMIT 1`
    );

    const row = rows[0];
    return {
      restaurantName: row?.restaurant_name || "Haven Restaurant",
      logoUrl: row?.logo_url ?? null,
    };
  } catch {
    return {
      restaurantName: "Haven Restaurant",
      logoUrl: null,
    };
  }
}
