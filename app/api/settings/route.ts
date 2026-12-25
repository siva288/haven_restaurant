import type { RowDataPacket } from "mysql2";
import { revalidatePath, revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentStaffUser } from "@/lib/auth";
import { getPool } from "@/lib/db";

interface SettingsRow extends RowDataPacket {
  restaurant_name: string;
  logo_url: string | null;
  phone: string | null;
  email: string | null;
  gstin: string | null;
  address: string | null;
}

const DEFAULT_SETTINGS = {
  restaurantName: "Haven Restaurant",
  logoUrl: null as string | null,
  phone: "",
  email: "",
  gstin: "",
  address: "",
};

export async function GET() {
  try {
    const user = await getCurrentStaffUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const pool = getPool();
    const [rows] = await pool.execute<SettingsRow[]>(
      `SELECT restaurant_name, logo_url, phone, email, gstin, address
       FROM restaurant_settings
       WHERE id = 1
       LIMIT 1`
    );

    const row = rows[0];
    if (!row) {
      return NextResponse.json({ settings: DEFAULT_SETTINGS });
    }

    return NextResponse.json({
      settings: {
        restaurantName: row.restaurant_name,
        logoUrl: row.logo_url,
        phone: row.phone ?? "",
        email: row.email ?? "",
        gstin: row.gstin ?? "",
        address: row.address ?? "",
      },
    });
  } catch (error) {
    console.error("Fetch settings error:", error);
    return NextResponse.json(
      { error: "Unable to load restaurant settings." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const user = await getCurrentStaffUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const restaurantName =
      typeof body?.restaurantName === "string"
        ? body.restaurantName.trim()
        : "";
    const logoUrl =
      typeof body?.logoUrl === "string" && body.logoUrl.startsWith("data:image/")
        ? body.logoUrl
        : null;
    const phone = typeof body?.phone === "string" ? body.phone.trim() : "";
    const email = typeof body?.email === "string" ? body.email.trim() : "";
    const gstin =
      typeof body?.gstin === "string" ? body.gstin.trim().toUpperCase() : "";
    const address =
      typeof body?.address === "string" ? body.address.trim() : "";

    if (!restaurantName || restaurantName.length > 150) {
      return NextResponse.json(
        { error: "Restaurant name must be between 1 and 150 characters." },
        { status: 400 }
      );
    }

    if (gstin && !/^[0-9A-Z]{15}$/.test(gstin)) {
      return NextResponse.json(
        { error: "Please enter a valid 15-character GSTIN." },
        { status: 400 }
      );
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (logoUrl && logoUrl.length > 3_000_000) {
      return NextResponse.json(
        { error: "Logo image is too large. Please upload an image under 2 MB." },
        { status: 400 }
      );
    }

    const pool = getPool();
    await pool.execute(
      `INSERT INTO restaurant_settings
         (id, restaurant_name, logo_url, phone, email, gstin, address, updated_by)
       VALUES (1, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         restaurant_name = VALUES(restaurant_name),
         logo_url = VALUES(logo_url),
         phone = VALUES(phone),
         email = VALUES(email),
         gstin = VALUES(gstin),
         address = VALUES(address),
         updated_by = VALUES(updated_by)`,
      [
        restaurantName,
        logoUrl,
        phone || null,
        email || null,
        gstin || null,
        address || null,
        user.id,
      ]
    );

    revalidateTag("restaurant-profile", "max");
    revalidatePath("/", "layout");

    return NextResponse.json({
      settings: {
        restaurantName,
        logoUrl,
        phone,
        email,
        gstin,
        address,
      },
    });
  } catch (error) {
    console.error("Save settings error:", error);
    return NextResponse.json(
      { error: "Unable to save restaurant settings." },
      { status: 500 }
    );
  }
}
