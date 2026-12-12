import { NextResponse } from "next/server";
import pool from "@/database/pool";
import { authMe } from "@/app/(authentication)/lib/authMe";
import { emailCheck as emailFormat } from "@/app/(authentication)/lib/inputValidation";
import { sendOTP, CodeNotSentError } from "@/app/(authentication)/lib/sendOTP";
import { CODE_NOT_SENT } from "@/lib/features";
import { canSendCode, TOO_MANY_CODES } from "@/lib/rateLimit";
import { tooLong } from "@/lib/inputRules";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    if (request.headers.get("x-requested-with") !== "XMLHttpRequest") {
      return NextResponse.json({ message: "Security check failed." }, { status: 403 });
    }

    const { user } = await authMe();
    if (!user) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { username, email, phone } = await request.json();

    if (typeof username !== "string" || typeof email !== "string" || !username.trim() || !email.trim()) {
      return NextResponse.json({ message: "Username and Email are required." }, { status: 400 });
    }
    if (phone != null && typeof phone !== "string") {
      return NextResponse.json({ message: "Invalid phone number." }, { status: 400 });
    }
    const lengthError = tooLong({ Username: [username, 50], Email: [email, 254], Phone: [phone, 20] });
    if (lengthError) return NextResponse.json({ message: lengthError }, { status: 400 });
    if (phone?.trim() && !/^\+?[0-9 -]{6,20}$/.test(phone.trim())) {
      return NextResponse.json({ message: "Enter a valid phone number." }, { status: 400 });
    }

    const newEmail = email.trim().toLowerCase();
    const emailChanged = newEmail !== user.email.toLowerCase();
    if (emailChanged && !emailFormat.safeParse({ email: newEmail }).success) {
      return NextResponse.json({ message: "Invalid email format" }, { status: 400 });
    }

    // 1. Verify email uniqueness
    const emailCheck = await pool.query(
      "SELECT 1 FROM users WHERE email = $1 AND uid != $2",
      [newEmail, user.uid]
    );
    if (emailCheck.rowCount! > 0) {
      return NextResponse.json({ message: "Email is already in use by another account." }, { status: 409 });
    }

    // 2. Verify phone uniqueness if provided
    const trimmedPhone = phone?.trim() || null;
    if (trimmedPhone) {
      const phoneCheck = await pool.query(
        "SELECT 1 FROM users WHERE phone = $1 AND uid != $2",
        [trimmedPhone, user.uid]
      );
      if (phoneCheck.rowCount! > 0) {
        return NextResponse.json({ message: "Phone number is already in use by another account." }, { status: 409 });
      }
    }

    // 3. Perform update. The email changes only after its code is entered.
    await pool.query("UPDATE users SET username = $1, phone = $2 WHERE uid = $3", [
      username.trim(),
      trimmedPhone,
      user.uid,
    ]);

    if (emailChanged) {
      if (!canSendCode(newEmail)) {
        return NextResponse.json({ message: TOO_MANY_CODES }, { status: 429 });
      }
      await sendOTP(newEmail, user.uid, "change-email", 10);
    }

    return NextResponse.json({
      success: true,
      needsEmailCode: emailChanged,
      message: emailChanged
        ? `We sent a code to ${newEmail}. Enter it to finish changing your email.`
        : "Profile information updated successfully.",
      user: { username: username.trim(), email: user.email, phone: trimmedPhone },
    });
  } catch (error) {
    if (error instanceof CodeNotSentError) {
      return NextResponse.json({ message: CODE_NOT_SENT }, { status: 503 });
    }
    console.error("Update info error:", error);
    return NextResponse.json({ message: "Internal server error." }, { status: 500 });
  }
}

export async function GET() {
  try {
    const { user } = await authMe();
    if (!user) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const res = await pool.query(
      `SELECT uid, username, email, phone, address, city, postal_code
       FROM users
       WHERE uid = $1`,
      [user.uid]
    );

    if (res.rowCount === 0) {
      return NextResponse.json({ message: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, user: res.rows[0] });
  } catch (error) {
    console.error("GET user info error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
