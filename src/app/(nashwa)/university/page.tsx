import PageShell from "@/components/PageShell";
import pool from "@/database/pool";
import { profileData } from "@/app/(nashwa)/profile/lib/ProfileData";
import { authMe } from "@/app/(authentication)/lib/authMe";
import { getT } from "@/i18n/server";
import InstitutionsClient, { type InstitutionRow } from "./InstitutionsClient";

// The browser tab title, in the visitor's language
export async function generateMetadata() {
  const t = await getT();
  return { title: `${t.inst.title} - Nashwa` };
}

export const dynamic = "force-dynamic";

export default async function UniversityPage() {
  const t = await getT();
  const [profile, { user }] = await Promise.all([profileData(), authMe()]);
  let institutions: InstitutionRow[] = [];

  try {
    const res = await pool.query(
      `SELECT pu.university_uid, pu.university_name, pu.short_name, pu.institution_type, pu.city, pu.logo_url,
              COUNT(s.shop_uid)::int AS shop_count
       FROM partner_university pu
       LEFT JOIN shop_join_university sju ON sju.university_uid = pu.university_uid AND sju.status = 'approved'
       LEFT JOIN shop s ON s.shop_uid = sju.shop_uid AND s.status = 'approved' AND s.is_blocked = FALSE
       WHERE pu.status = 'approved'
       GROUP BY pu.university_uid
       ORDER BY shop_count DESC, pu.university_name ASC`,
    );
    institutions = res.rows;
  } catch (error) {
    console.error("Error loading institutions:", error);
  }

  return (
    <PageShell title={t.inst.title} text={t.inst.intro}>
      <InstitutionsClient institutions={institutions} myUniversity={profile?.university_uid ?? null} loggedIn={Boolean(user)} />
    </PageShell>
  );
}
