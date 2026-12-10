import { NextResponse } from "next/server";
import { RegisterInputCheck } from "@/app/(authentication)/lib/inputValidation";
import pool from "@/database/pool";
import bcrypt from "bcryptjs";
import { sendOTP } from "@/app/(authentication)/lib/sendOTP";
import { canSendCode, getIp, takeRequest, TOO_MANY_CODES } from "@/lib/rateLimit";
import { issueJWT, setTokenCookie } from "@/app/(authentication)/lib/jwtUtils";

export async function POST(request: Request) {
  const client = await pool.connect();
  let transactionActive = false;

  try {
    if (request.headers.get("x-requested-with") !== "XMLHttpRequest") {
      return NextResponse.json(
        { message: "Security check failed" },
        { status: 403 },
      );
    }

    const body = await request.json();
    const validation = RegisterInputCheck.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { message: validation.error.issues[0].message },
        { status: 400 },
      );
    }

    const { username, email, password } = validation.data;

    if (!takeRequest(`register:${getIp(request)}`, 10, 60) || !canSendCode(email)) {
      return NextResponse.json({ message: TOO_MANY_CODES }, { status: 429 });
    }
    const uid = crypto.randomUUID();
    const hashedPassword = await bcrypt.hash(password, 12);

    await client.query("BEGIN");
    transactionActive = true;

    await client.query(
      `INSERT INTO users (uid, username, email, password_hash) VALUES ($1, $2, $3, $4)`,
      [uid, username, email, hashedPassword],
    );

    await client.query("COMMIT");
    transactionActive = false;

    await sendOTP(email, uid, "verify-account", 10);

    const emailToken = await issueJWT(
      {
        email: email,
        uid: uid,
        purpose: "verify-account",
      },
      "30m",
    );

    const response = NextResponse.json(
      {
        success: true,
        message: "Registration successful! Verify your account.",
      },
      { status: 201 },
    );

    setTokenCookie(response, "auth-intent-token", emailToken, 30 * 60);

    return response;
  } catch (error) {
    if (transactionActive) await client.query("ROLLBACK");
    if ((error as { code?: string }).code === "23505") {
      return NextResponse.json(
        { message: "This email already has an account. Please log in." },
        { status: 409 },
      );
    }
    console.error("Register Error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  } finally {
    client.release();
  }
}
