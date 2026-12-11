import { notFound, redirect } from "next/navigation";
import pool from "@/database/pool";
import { adminAuthMe } from "@/app/admin/lib/adminAuthMe";
import { getT } from "@/i18n/server";
import AdminShopSales from "./AdminShopSales";

export const dynamic = "force-dynamic";

export default async function AdminShopSalesPage({ params }: { params: Promise<{ shopUid: string }> }) {
  const { admin } = await adminAuthMe();
  if (!admin) redirect("/admin/login");
  const { shopUid } = await params;
  const res = await pool.query("SELECT shop_name FROM shop WHERE shop_uid = $1", [shopUid]);
  if (!res.rowCount) notFound();
  const t = await getT();
  return <AdminShopSales shopUid={shopUid} shopName={res.rows[0].shop_name} backLabel={t.adminSales.back} />;
}
