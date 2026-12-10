import { redirect } from "next/navigation";
import pool from "@/database/pool";
import { adminAuthMe } from "@/app/admin/lib/adminAuthMe";
import AdminPaymentsClient, { type PlatformPayment } from "./AdminPaymentsClient";

export const dynamic = "force-dynamic";

export default async function AdminPaymentsPage() {
  const { admin } = await adminAuthMe();
  if (!admin) redirect("/admin/login");

  const res = await pool.query(
    `SELECT p.payment_uid, p.amount, p.method, p.reference, p.status, p.created_at,
            s.shop_name, s.shop_phone, s.platform_debt
     FROM platform_payment p
     JOIN shop s ON s.shop_uid = p.shop_uid
     ORDER BY (p.status = 'pending') DESC, p.created_at DESC
     LIMIT 100`,
  );
  const payments: PlatformPayment[] = res.rows.map((row) => ({
    ...row,
    created_at: row.created_at.toISOString(),
  }));

  return <AdminPaymentsClient payments={payments} />;
}
