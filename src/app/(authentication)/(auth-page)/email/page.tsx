import Logo from "@/app/(nashwa)/navbar/Logo";
import { features } from "@/lib/features";
import EmailForm from "./EmailForm";
import { getT } from "@/i18n/server";

const AccountEmail = async () => {
  const t = await getT();
  return (
    <div className="min-w-full flex justify-center gap-5">
      <div className="bg-white mt-5 lg:mt-0 flex flex-col p-6 gap-4 w-full max-w-md border border-line rounded-2xl">
        <Logo />
        <div className="flex flex-col gap-1">
          <h1 className="text-lg font-semibold leading-tight">{t.auth.emailTitle}</h1>
          <p className="text-sm text-muted">{t.auth.emailIntro}</p>
        </div>

        <EmailForm google={features.google()} />
      </div>
    </div>
  );
};

export default AccountEmail;
