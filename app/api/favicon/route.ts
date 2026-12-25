import { NextRequest, NextResponse } from "next/server";
import { getRestaurantProfile } from "@/lib/settings";

export async function GET(request: NextRequest) {
  const profile = await getRestaurantProfile();

  if (profile.logoUrl) {
    const match = profile.logoUrl.match(
      /^data:(image\/(?:png|jpeg|jpg|webp|x-icon|svg\+xml));base64,(.+)$/i
    );
    if (match) {
      const mimeType = match[1] === "image/jpg" ? "image/jpeg" : match[1];
      const buffer = Buffer.from(match[2], "base64");
      return new NextResponse(buffer, {
        status: 200,
        headers: {
          "Content-Type": mimeType,
          "Cache-Control": "no-store, must-revalidate",
        },
      });
    }
  }

  return NextResponse.redirect(new URL("/default-favicon.ico", request.url));
}
