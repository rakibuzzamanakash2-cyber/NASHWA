import AdminLoginForm from "./AdminLoginForm";
import LogoMark from "@/components/LogoMark";
import LanguageSwitch from "@/i18n/LanguageSwitch";
import { getT } from "@/i18n/server";

// The browser tab title, in the visitor's language
export async function generateMetadata() {
  const t = await getT();
  return { title: `${t.titles.adminLogin} - Nashwa`, description: "Secure administrative login for Nashwa platform." };
}

const AdminLoginPage = async () => {
  const t = await getT();
  return (
    <div className="flex min-h-dvh flex-col">
      <div className="gamcha h-16 shrink-0" aria-hidden="true" />
      <div className="flex flex-1 items-start justify-center px-3 py-6 md:items-center">
        <div className="card flex w-full max-w-md flex-col gap-5 p-6">
          <div className="flex items-center gap-3">
            <LogoMark size={44} />
            <div>
              <h1 className="text-2xl font-bold leading-tight text-brand">Nashwa <span className="text-[#1a1a1a]">{t.admin.admin}</span></h1>
              <p className="text-sm text-muted">{t.admin.signInWithYour}</p>
            </div>
          </div>
          <AdminLoginForm />
          <div className="flex justify-center"><LanguageSwitch /></div>
        </div>
      </div>
    </div>
  );
};

export default AdminLoginPage;
