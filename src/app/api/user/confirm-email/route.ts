import { NextResponse } from "next/server";
import pool from "@/database/pool";
import { authMe } from "@/app/(authentication)/lib/authMe";
import { checkOTP } from "@/app/(authentication)/lib/checkOTP";

// POST — finish an email change with the code sent to the new address
export async function POST(request: Request) {
  if (request.headers.get("x-requested-with") !== "XMLHttpRequest") {
    return NextResponse.json({ message: "Security check failed." }, { status: 403 });
  }
  const { user } = await authMe();
  if (!user) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  try {
    const { otp } = await request.json();
    const check = await checkOTP(user.uid, "change-email", otp);
    if (!check.ok) {
      return NextResponse.json({ message: check.message }, { status: check.status });
    }

    await pool.query("UPDATE users SET email = $1 WHERE uid = $2", [check.email, user.uid]);
    return NextResponse.json({ success: true, message: "Email address updated.", email: check.email });
  } catch (error) {
    if ((error as { code?: string }).code === "23505") {
      return NextResponse.json({ message: "Email is already in use by another account." }, { status: 409 });
    }
    console.error("Confirm email error:", error);
    return NextResponse.json({ message: "Internal server error." }, { status: 500 });
  }
}
