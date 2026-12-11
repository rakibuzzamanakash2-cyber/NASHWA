import { redirect } from "next/navigation";
import LogoMark from "@/components/LogoMark";
import { adminAuthMe } from "@/app/admin/lib/adminAuthMe";
import { getWaitingCounts } from "@/app/admin/lib/waitingCounts";
import AdminLogoutButton from "../component/AdminLogoutButton";
import LanguageSwitch from "@/i18n/LanguageSwitch";
import AdminNav from "../component/AdminNav";
import { getT } from "@/i18n/server";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const t = await getT();
  const { admin, clearCookies } = await adminAuthMe();
  if (clearCookies) redirect("/api/clear-cookie?admin=1");
  if (!admin) redirect("/admin/login");

  const counts = await getWaitingCounts();

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-line bg-white px-3 py-2 md:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <LogoMark size={36} />
          <div className="min-w-0">
            <p className="text-xl font-bold leading-none text-brand">Nashwa <span className="text-[#1a1a1a]">{t.admin.admin}</span></p>
            <p className="mt-1 truncate text-sm leading-tight text-muted">{admin.admin_email}</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <LanguageSwitch />
          <AdminLogoutButton />
        </div>
      </header>
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <AdminNav counts={counts} />
        <main className="min-h-0 min-w-0 flex-1 overflow-y-auto custom-scrollbar">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-3 py-4 md:px-6 md:py-6">{children}</div>
        </main>
      </div>
    </div>
  );
}
