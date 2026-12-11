import { redirect } from "next/navigation";
import { adminAuthMe } from "@/app/admin/lib/adminAuthMe";
import { getT } from "@/i18n/server";
import { loadCommission } from "@/lib/commissionServer";
import AdminCommissionClient from "./AdminCommissionClient";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const t = await getT();
  return { title: `${t.commission.title} - Nashwa` };
}

export default async function AdminCommissionPage() {
  const { admin } = await adminAuthMe();
  if (!admin) redirect("/admin/login");
  const data = await loadCommission();
  return <AdminCommissionClient {...data} />;
}
