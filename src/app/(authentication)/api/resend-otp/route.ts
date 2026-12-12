import { NextResponse } from "next/server";
import { issueJWT, setTokenCookie } from "@/app/(authentication)/lib/jwtUtils";
import { sendOTP, CodeNotSentError } from "@/app/(authentication)/lib/sendOTP";
import { CODE_NOT_SENT } from "@/lib/features";
import { canSendCode, TOO_MANY_CODES } from "@/lib/rateLimit";
import { getAuthIntent, type OTPPurpose } from "@/app/(authentication)/lib/authIntent";

export async function POST(request: Request) {
  try {
    if (request.headers.get("x-requested-with") !== "XMLHttpRequest") {
      return NextResponse.json(
        { message: "Security check failed" },
        { status: 403 },
      );
    }

    const intent = await getAuthIntent(["verify-account", "password-reset"]);
    if (!intent) {
      return NextResponse.json(
        { message: "Your session has expired. Please start again." },
        { status: 401 },
      );
    }

    const { email, uid } = intent;
    const purpose = intent.purpose as OTPPurpose;

    if (!canSendCode(email)) {
      return NextResponse.json({ message: TOO_MANY_CODES }, { status: 429 });
    }

    await sendOTP(email, uid, purpose, 10);

    const response = NextResponse.json(
      { success: true, message: "A new code has been sent to your email!" },
      { status: 200 },
    );
    const payload = { email, purpose, uid };
    const authIntentToken = await issueJWT(payload, "30m");
    setTokenCookie(response, "auth-intent-token", authIntentToken, 30 * 60);

    return response;
  } catch (error) {
    if (error instanceof CodeNotSentError) {
      return NextResponse.json({ message: CODE_NOT_SENT }, { status: 503 });
    }
    console.error("Resend OTP Route Error:", error);
    return NextResponse.json(
      { message: "Failed to resend code" },
      { status: 500 },
    );
  }
}
