import { NextResponse } from "next/server";
import { issueJWT, setTokenCookie } from "@/app/(authentication)/lib/jwtUtils";
import { sendOTP, CodeNotSentError } from "@/app/(authentication)/lib/sendOTP";
import { CODE_NOT_SENT } from "@/lib/features";
import { canSendCode, TOO_MANY_CODES } from "@/lib/rateLimit";
import { getAuthIntent } from "@/app/(authentication)/lib/authIntent";

export async function POST(request: Request) {
  try {
    if (request.headers.get("x-requested-with") !== "XMLHttpRequest") {
      return NextResponse.json(
        { message: "Security check failed" },
        { status: 403 },
      );
    }

    const intent = await getAuthIntent(["enter-password", "password-reset"]);
    if (!intent) {
      return NextResponse.json(
        { message: "Your session has expired. Please start again." },
        { status: 401 },
      );
    }

    const { email, uid } = intent;

    if (!canSendCode(email)) {
      return NextResponse.json({ message: TOO_MANY_CODES }, { status: 429 });
    }

    await sendOTP(email, uid, "password-reset", 10);

    const payload = {
      email,
      uid,
      purpose: "password-reset",
    };
    const authIntentToken = await issueJWT(payload, "30m");

    const response = NextResponse.json(
      {
        success: true,
        message: "Password reset code sent to your email!",
        redirect: "/otp-verification",
      },
      { status: 200 },
    );

    setTokenCookie(response, "auth-intent-token", authIntentToken, 30 * 60);

    return response;
  } catch (error) {
    if (error instanceof CodeNotSentError) {
      return NextResponse.json({ message: CODE_NOT_SENT }, { status: 503 });
    }
    console.error("Forgot Password Route Error:", error);
    return NextResponse.json(
      { message: "Failed to process request. Please try again later." },
      { status: 500 },
    );
  }
}
