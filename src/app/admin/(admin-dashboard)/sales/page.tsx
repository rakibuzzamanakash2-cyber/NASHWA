import { redirect } from "next/navigation";
import { adminAuthMe } from "@/app/admin/lib/adminAuthMe";
import { getT } from "@/i18n/server";
import AdminSalesClient from "./AdminSalesClient";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const t = await getT();
  return { title: `${t.adminSales.title} - Nashwa` };
}

export default async function AdminSalesPage() {
  const { admin } = await adminAuthMe();
  if (!admin) redirect("/admin/login");
  return <AdminSalesClient />;
}
