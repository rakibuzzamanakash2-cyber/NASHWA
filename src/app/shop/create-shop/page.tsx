import { DEFAULT_COMMISSION_FALLBACK, DEFAULT_RATE_SQL, percentText } from "@/lib/commission";
import pool from "@/database/pool";
import Logo from "@/app/(nashwa)/navbar/Logo";
import { authMe } from "@/app/(authentication)/lib/authMe";
import { redirect } from "next/navigation";

import CreateShopSteps from "./component/CreateShopSteps";
import Step1Form from "./component/Step1Form";
import Step2Form from "./component/Step2Form";
import Step3Form from "./component/Step3Form";

import { cookies } from "next/headers";
import { verifyJWT } from "@/app/(authentication)/lib/jwtUtils";
import { CreateShopPayload } from "./lib/utils";
import { getT } from "@/i18n/server";

// The browser tab title, in the visitor's language
export async function generateMetadata() {
  const t = await getT();
  return { title: `${t.titles.openShop} - Nashwa`};
}

const CreateShop = async () => {
  const t = await getT();
  const { user } = await authMe();
  if (!user) {
    redirect("/");
  }
  // The fee new shops start on
  const defaultRate = await pool
    .query(`SELECT ${DEFAULT_RATE_SQL}::float AS rate`)
    .then((r) => r.rows[0].rate as number)
    .catch(() => DEFAULT_COMMISSION_FALLBACK);

  if (user.owned_shops && user.owned_shops.length >= 2) {
    redirect("/profile");
  }

  const cookieStore = await cookies();
  const token = cookieStore.get("create-shop-token")?.value;
  const payload = token
    ? ((await verifyJWT(token)) as CreateShopPayload)
    : null;

  const currentStep = payload?.step || 1;

  const renderStepForm = () => {
    if (currentStep == 1) return <Step1Form defaultValues={payload} />;
    else if (currentStep == 2) return <Step2Form defaultValues={payload} />;
    else if (currentStep == 3) return <Step3Form />;
    else return <Step1Form defaultValues={payload} />;
  };

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-3 px-2 py-3 md:gap-4 md:px-4 md:py-5">
      <div className="card flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3.5 md:px-6">
        <Logo />
        <CreateShopSteps step={currentStep} />
      </div>

      <div className="grid items-start gap-3 md:grid-cols-2 md:gap-4">
        <div className="card order-first p-4 md:order-last md:p-6">{renderStepForm()}</div>

        <div className="card overflow-hidden">
          <div className="gamcha h-14 md:h-28" aria-hidden="true" />
          <div className="p-4 md:p-6">
            <h1 className="text-xl font-bold leading-tight">{t.cshop.openYourShopOn}</h1>
            <p className="mt-1 text-sm text-muted">{t.cshop.keepTheseReadyIt}</p>
            <ul className="mt-3 flex list-disc flex-col gap-1.5 pl-5 text-sm marker:text-brand">
              <li>{t.cshop.shopNameEmailAnd}</li>
              <li>{t.cshop.yourLocationAndShort}</li>
              <li>{t.cshop.pdfOfBothSides}</li>
            </ul>
            <p className="mt-4 border-t border-line pt-3 text-sm text-muted">
              {t.cshop.adminChecksFee(percentText(defaultRate))}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateShop;
