import { NextRequest, NextResponse } from "next/server";
import {
  createStaffSession,
  findActiveStaffByEmail,
  SESSION_COOKIE_NAME,
  verifyPassword,
} from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const email = typeof body?.email === "string" ? body.email.trim() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Staff email and password are required." },
        { status: 400 }
      );
    }

    const staff = await findActiveStaffByEmail(email);
    if (!staff) {
      return NextResponse.json(
        { error: "Invalid staff email or password." },
        { status: 401 }
      );
    }

    const passwordMatches = await verifyPassword(password, staff.passwordHash);
    if (!passwordMatches) {
      return NextResponse.json(
        { error: "Invalid staff email or password." },
        { status: 401 }
      );
    }

    const forwardedFor = request.headers.get("x-forwarded-for");
    const ipAddress =
      forwardedFor?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      null;
    const userAgent = request.headers.get("user-agent");

    const user = {
      id: staff.id,
      email: staff.email,
      fullName: staff.fullName,
      role: staff.role,
    };

    const { token, expiresAt } = await createStaffSession(user, {
      userAgent,
      ipAddress,
    });

    const response = NextResponse.json({ user }, { status: 200 });
    response.cookies.set({
      name: SESSION_COOKIE_NAME,
      value: token,
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      expires: expiresAt,
    });

    return response;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Unable to sign in right now. Please try again." },
      { status: 500 }
    );
  }
}
