import Link from "next/link";
import { features } from "@/lib/features";
import { Mail } from "@mynaui/icons-react";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { verifyJWT } from "@/app/(authentication)/lib/jwtUtils";
import Logo from "@/app/(nashwa)/navbar/Logo";
import RegistrationForm from "./RegistrationForm";
import { getT } from "@/i18n/server";

const Registration = async () => {
  const t = await getT();
  const cookieStore = await cookies();
  const token = cookieStore.get("auth-intent-token")?.value;

  const payload = token ? await verifyJWT(token) : null;
  if (!payload || payload.purpose !== "create-account") {
    redirect("/email");
  }
  return (
    <div className="min-w-full flex justify-center">
      <div className="bg-white mt-5 lg:mt-0 flex flex-col p-6 gap-4 w-full max-w-md border border-line rounded-2xl">
        <Logo />
        <p className="text-sm">{t.auth.createYours}</p>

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
            {t.auth.change}
          </Link>
        </div>

        <RegistrationForm email={payload.email as string} google={features.google()} />

        <div className="flex flex-col leading-none gap-1 w-fit">
          <p className="text-sm">{t.auth.haveAccount}</p>
          <Link
            href="/email"
            className="text-xs text-brand hover:underline w-fit"
          >
            {t.auth.otherEmail}
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Registration;
