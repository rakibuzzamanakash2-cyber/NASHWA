import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyJWT } from "@/app/(authentication)/lib/jwtUtils";
import { Mail } from "@mynaui/icons-react";
import Logo from "@/app/(nashwa)/navbar/Logo";
import OTPForm from "./OTPForm";

import React from "react";

const OTP = async () => {
  const cookieStore = await cookies();
  const token = cookieStore.get("auth-intent-token")?.value;

  if (!token) redirect("/email");

  const payload = token ? await verifyJWT(token) : null;

  const isVerifyAccount = payload?.purpose === "verify-account";
  const isPasswordReset = payload?.purpose === "password-reset";

  if (!payload || (!isVerifyAccount && !isPasswordReset)) {
    redirect("/email");
  }

  let headerText;
  if (isVerifyAccount) {
    headerText = "We emailed you a 6-digit code. Enter it to verify your account.";
  } else if (isPasswordReset) {
    headerText = "We emailed you a 6-digit code. Enter it to reset your password.";
  }

  return (
    <div className="min-w-full flex justify-center">
      <div className="bg-white mt-5 lg:mt-0 flex flex-col p-6 gap-4 w-full max-w-md border border-line rounded-2xl">
        <Logo />

        <p className="text-sm">{headerText}</p>

        <div className="flex justify-center items-center leading-none gap-2 w-fit text-sm">
          <Mail
            color="#787878"
            size={20}
            stroke={1.5}
            className="min-w-4.5 mt-0.5"
          />
          <p>{payload.email as string}</p>
          <Link
            href="/email"
            className="text-brand hover:underline w-fit"
          >
            change
          </Link>
        </div>

        <OTPForm />
      </div>
    </div>
  );
};

export default OTP;
