import { redirect } from "next/navigation";
import { adminAuthMe } from "@/app/admin/lib/adminAuthMe";
import { getT } from "@/i18n/server";
import AdminProductsClient from "./AdminProductsClient";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const t = await getT();
  return { title: `${t.moderation.title} - Nashwa` };
}

export default async function AdminProductsPage() {
  const { admin } = await adminAuthMe();
  if (!admin) redirect("/admin/login");
  return <AdminProductsClient />;
}
