import { redirect } from "next/navigation";
import pool from "@/database/pool";
import { adminAuthMe } from "@/app/admin/lib/adminAuthMe";
import AdminReportsClient, { type ReportedProduct } from "./AdminReportsClient";

export const dynamic = "force-dynamic";

// Reports grouped by product: the admin decides once per product, and that
// answers every report on it
export default async function AdminReportsPage() {
  const { admin, clearCookies } = await adminAuthMe();
  if (clearCookies) redirect("/api/clear-cookie?admin=1");
  if (!admin) redirect("/admin/login");

  let products: ReportedProduct[] = [];
  try {
    const res = await pool.query(`
      SELECT p.product_uid, p.title, p.price, p.status, p.removed_by, p.removed_reason,
             s.shop_name, s.shop_uid,
             (SELECT image_url FROM product_image WHERE product_uid = p.product_uid ORDER BY position, id LIMIT 1) AS image,
             COUNT(*) FILTER (WHERE r.status = 'pending')::int AS open_reports,
             MAX(r.created_at) AS last_report,
             json_agg(json_build_object(
               'report_uid', r.report_uid, 'reason', r.reason, 'status', r.status,
               'action_taken', r.action_taken, 'created_at', r.created_at, 'reporter_name', u.username
             ) ORDER BY (r.status = 'pending') DESC, r.created_at DESC) AS reports
      FROM report r
      JOIN product p ON p.product_uid = r.product_uid
      JOIN shop s ON s.shop_uid = p.shop_uid
      LEFT JOIN users u ON u.uid = r.reporter_uid
      -- a product its seller deleted needs no decision
      WHERE NOT (p.status = 'removed' AND p.removed_by = 'owner')
      GROUP BY p.product_uid, s.shop_uid
      ORDER BY (p.status = 'under_review') DESC, open_reports DESC, last_report DESC
      LIMIT 200
    `);
    products = res.rows.map((row) => ({ ...row, last_report: row.last_report.toISOString() }));
  } catch (error) {
    console.error("Error loading admin reports page:", error);
  }

  return <AdminReportsClient products={products} />;
}
