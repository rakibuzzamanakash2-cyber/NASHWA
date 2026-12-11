import PageShell, { EmptyState } from "@/components/PageShell";
import Photo from "@/components/Photo";
import Link from "next/link";
import pool from "@/database/pool";
import { Building } from "@mynaui/icons-react";
import { profileData } from "@/app/(nashwa)/profile/lib/ProfileData";
import { getT } from "@/i18n/server";

// The browser tab title, in the visitor's language
export async function generateMetadata() {
  const t = await getT();
  return { title: `${t.titles.universities} - Nashwa`};
}

export const dynamic = "force-dynamic";

type UniversityRow = {
  university_uid: string;
  university_name: string;
  logo_url: string | null;
  shop_count: number;
};

export default async function UniversityPage() {
  const t = await getT();
  const profile = await profileData();
  let universities: UniversityRow[] = [];

  try {
    const res = await pool.query(
      `SELECT pu.university_uid,
              pu.university_name,
              pu.logo_url,
              COUNT(s.shop_uid)::int AS shop_count
       FROM partner_university pu
       LEFT JOIN shop_join_university sju ON sju.university_uid = pu.university_uid AND sju.status = 'approved'
       LEFT JOIN shop s ON s.shop_uid = sju.shop_uid AND s.status = 'approved' AND s.is_blocked = FALSE
       GROUP BY pu.university_uid, pu.university_name, pu.logo_url
       HAVING COUNT(s.shop_uid) > 0
       ORDER BY pu.university_name ASC`
    );

    universities = res.rows;
  } catch (error) {
    console.error("Error loading universities:", error);
  }

  return (
    <PageShell title={t.lists.universities} text={t.lists.universitiesText}>
      {universities.length === 0 ? (
        <EmptyState title={t.lists.noUniversities} text={t.lists.noUniversitiesText} />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {universities.map((uni) => (
            <Link key={uni.university_uid} href={`/university/${uni.university_uid}`} className="card group flex items-center gap-3.5 p-3.5 hover:border-brand transition-colors">
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-brand/10 text-brand flex items-center justify-center">
                <Photo src={uni.logo_url} alt="" fill sizes="64px" className="object-cover" fallback={<Building size={26} stroke={1.5} />} />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-bold leading-tight group-hover:text-brand">{uni.university_name}</h2>
                <p className="mt-0.5 text-xs text-muted">{t.lists.shopCount(uni.shop_count)}</p>
                {profile?.university_uid === uni.university_uid && (
                  <p className="text-xs font-semibold text-brand">{t.lists.yourUniversity}</p>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </PageShell>
  );
}
