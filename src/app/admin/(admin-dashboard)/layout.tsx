import AdminNav from "../component/AdminNav";
import { redirect } from "next/navigation";
import { adminAuthMe } from "@/app/admin/lib/adminAuthMe";
import AdminLogoutButton from "../component/AdminLogoutButton";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { admin, clearCookies } = await adminAuthMe();

  if (clearCookies) {
    redirect("/api/clear-cookie?admin=1");
  }

  if (!admin) {
    redirect("/admin/login");
  }

  return (
    <div className="flex flex-col md:flex-row h-dvh w-full bg-[#121212] text-[#e0e0e0] overflow-hidden [--color-brand:#c9625b] [--color-line:#333]">
      {/* Admin Sidebar */}
      <aside className="w-full md:w-64 bg-[#181818] border-b md:border-b-0 md:border-r border-[#2a2a2a] flex flex-col shrink-0">
        {/* Branding */}
        <div className="px-4 py-3 md:p-6 md:border-b border-[#2a2a2a] flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <p className="font-bold text-lg leading-tight text-white">Nashwa admin</p>
            <p className="text-2xs text-gray-400 truncate">{admin.admin_email}</p>
          </div>
          <div className="md:hidden">
            <AdminLogoutButton />
          </div>
        </div>

        <AdminNav />

        {/* Footer controls */}
        <div className="hidden md:block p-4 border-t border-[#2a2a2a] bg-[#181818] shrink-0">
          <AdminLogoutButton />
        </div>
      </aside>

      {/* Main panel */}
      <main className="flex-1 flex flex-col overflow-hidden min-w-0 bg-[#121212]">
        {/* Content body */}
        <div className="flex-1 overflow-y-auto p-3 md:p-6 flex flex-col gap-6 custom-scrollbar">
          {children}
        </div>
      </main>
    </div>
  );
}
