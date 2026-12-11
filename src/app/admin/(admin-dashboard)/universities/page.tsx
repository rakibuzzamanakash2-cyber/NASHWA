import type { ComponentProps } from "react";
import { redirect } from "next/navigation";
import pool from "@/database/pool";
import { adminAuthMe } from "@/app/admin/lib/adminAuthMe";
import AdminUniversitiesClient from "./AdminUniversitiesClient";

export const dynamic = "force-dynamic";

export default async function AdminUniversitiesPage() {
  const { admin, clearCookies } = await adminAuthMe();

  if (clearCookies) {
    redirect("/api/clear-cookie?admin=1");
  }

  if (!admin) {
    redirect("/admin/login");
  }

  let universities: ComponentProps<typeof AdminUniversitiesClient>["universities"] = [];
  let joinRequests: ComponentProps<typeof AdminUniversitiesClient>["requests"] = [];

  try {
    // 1. Fetch universities
    const uniRes = await pool.query(
      `SELECT pu.university_uid, pu.university_name, pu.description, pu.logo_url,
              pu.short_name, pu.institution_type, pu.city, pu.status, pu.created_at,
              u.username AS requested_by_name,
              (SELECT COUNT(*) FROM shop_join_university sju WHERE sju.university_uid = pu.university_uid AND sju.status = 'approved')::int AS shop_count
       FROM partner_university pu
       LEFT JOIN users u ON u.uid = pu.requested_by
       ORDER BY pu.university_name ASC`
    );
    universities = uniRes.rows.map((row) => ({ ...row, created_at: row.created_at.toISOString() }));

    // 2. Fetch pending and processed shop join requests
    const reqRes = await pool.query(`
      SELECT sju.id, sju.shop_uid, sju.university_uid, sju.student_id, sju.status, sju.created_at,
             s.shop_name, s.shop_email, s.shop_phone, s.owner_uid,
             u.university_name
      FROM shop_join_university sju
      JOIN shop s ON sju.shop_uid = s.shop_uid
      JOIN partner_university u ON sju.university_uid = u.university_uid
      ORDER BY sju.created_at DESC
    `);
    joinRequests = reqRes.rows;
  } catch (error) {
    console.error("Error loading admin universities page:", error);
  }

  return (
    <AdminUniversitiesClient
      universities={universities}
      requests={joinRequests}
    />
  );
}
