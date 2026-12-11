import Link from "next/link";
import { Mail } from "@mynaui/icons-react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyJWT } from "@/app/(authentication)/lib/jwtUtils";
import Logo from "@/app/(nashwa)/navbar/Logo";
import PasswordForm from "./PasswordForm";
import { getT } from "@/i18n/server";

const Password = async () => {
  const t = await getT();
  const cookieStore = await cookies();
  const token = cookieStore.get("auth-intent-token")?.value;

  const payload = token ? await verifyJWT(token) : null;
  if (!payload || payload.purpose !== "enter-password") {
    redirect("/email");
  }

  return (
    <div className="min-w-full flex justify-center">
      <div className="bg-white mt-5 lg:mt-0 flex flex-col p-6 gap-4 w-full max-w-md border border-line rounded-2xl">
        <Logo />
        <p className="text-sm">{t.auth.passwordIntro}</p>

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
        <PasswordForm
          email={payload.email as string}
          uid={payload.uid as string}
        />
      </div>
    </div>
  );
};

export default Password;
