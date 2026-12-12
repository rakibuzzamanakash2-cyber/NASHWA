import { redirect } from "next/navigation";
import prisma from "@/database/prisma";
import { adminAuthMe } from "@/app/admin/lib/adminAuthMe";
import AdminErrorsClient, { type SiteErrorRow } from "./AdminErrorsClient";

export const dynamic = "force-dynamic";

// Errors the live site ran into, newest first
export default async function AdminErrorsPage() {
  const { admin, clearCookies } = await adminAuthMe();
  if (clearCookies) redirect("/api/clear-cookie?admin=1");
  if (!admin) redirect("/admin/login");

  let rows: SiteErrorRow[] = [];
  try {
    const found = await prisma.siteError.findMany({ orderBy: { last_seen: "desc" }, take: 200 });
    rows = found.map((e) => ({
      fingerprint: e.fingerprint,
      source: e.source,
      message: e.message,
      stack: e.stack,
      route: e.route,
      method: e.method,
      count: e.count,
      first_seen: e.first_seen.toISOString(),
      last_seen: e.last_seen.toISOString(),
      fixed: e.fixed_at !== null,
    }));
  } catch (error) {
    console.error("Error loading site errors:", error);
  }
  return <AdminErrorsClient errors={rows} emailOn={Boolean(process.env.EMAIL_USER)} />;
}
