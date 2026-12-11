import { NextResponse } from "next/server";
import pool from "@/database/pool";
import bcrypt from "bcryptjs";
import { clearLimit, countRequest, isLimited, TOO_MANY_LOGINS } from "@/lib/rateLimit";
import { issueJWT, setTokenCookie } from "@/app/(authentication)/lib/jwtUtils";

export async function POST(request: Request) {
  try {
    if (request.headers.get("x-requested-with") !== "XMLHttpRequest") {
      return NextResponse.json(
        { message: "Security check failed." },
        { status: 403 },
      );
    }

    const { admin_email, password } = await request.json();

    if (!admin_email || !password) {
      return NextResponse.json(
        { message: "All fields are required." },
        { status: 400 },
      );
    }

    const limitKey = `admin-login:${String(admin_email).toLowerCase()}`;
    if (isLimited(limitKey, 5)) {
      return NextResponse.json({ message: TOO_MANY_LOGINS }, { status: 429 });
    }

    const adminRes = await pool.query(
      "SELECT uid AS admin_uid, email AS admin_email, password_hash, admin_token_version FROM users WHERE email = $1 AND role = 'admin'",
      [admin_email],
    );

    if ((adminRes.rowCount ?? 0) === 0) {
      countRequest(limitKey, 15);
      return NextResponse.json(
        { message: "Invalid admin credentials." },
        { status: 401 },
      );
    }

    const admin = adminRes.rows[0];

    const isMatch = await bcrypt.compare(password, admin.password_hash);
    if (!isMatch) {
      countRequest(limitKey, 15);
      return NextResponse.json(
        { message: "Invalid admin credentials." },
        { status: 401 },
      );
    }

    clearLimit(limitKey);

    const payload = {
      admin_uid: admin.admin_uid,
      admin_email: admin.admin_email,
      role: "admin",
      tv: admin.admin_token_version,
    };

    const adminToken = await issueJWT(payload, "1d");

    const response = NextResponse.json({
      success: true,
      message: "Admin login successful!",
      redirect: "/admin/dashboard",
    });

    setTokenCookie(response, "admin-token", adminToken, 24 * 60 * 60);

    return response;
  } catch (error) {
    console.error("Admin Login Error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}
