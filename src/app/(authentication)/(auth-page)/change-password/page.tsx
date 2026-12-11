import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyJWT } from "@/app/(authentication)/lib/jwtUtils";
import Logo from "@/app/(nashwa)/navbar/Logo";
import ChangePass from "./ChangePass";
import { getT } from "@/i18n/server";

const Change = async () => {
  const t = await getT();
  const cookieStore = await cookies();
  const token = cookieStore.get("auth-intent-token")?.value;

  const payload = token ? await verifyJWT(token) : null;
  if (!payload || payload.purpose !== "change-password") {
    redirect("/email");
  }

  return (
    <div className="min-w-full flex justify-center">
      <div className="bg-white mt-5 lg:mt-0 flex flex-col p-6 gap-4 w-full max-w-md border border-line rounded-2xl">
        <Logo />
        <p className="text-sm">{t.auth.newPasswordIntro}</p>
        <ChangePass
          email={payload.email as string}
          uid={payload.uid as string}
        />
        <p className="text-xs text-muted text-center">
          {t.auth.loggedOutEverywhere}
        </p>
      </div>
    </div>
  );
};

export default Change;
