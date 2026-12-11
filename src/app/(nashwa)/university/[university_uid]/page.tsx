import { notFound } from "next/navigation";
import pool from "@/database/pool";
import { authMe } from "@/app/(authentication)/lib/authMe";
import UniversityShopsClient from "./UniversityShopsClient";
import Link from "next/link";
import EventCard, { type EventListItem } from "@/components/events/EventCard";
import { dateLocale } from "@/i18n/types";
import type { Metadata } from "next";
import { shareMeta } from "@/lib/shareMeta";
import { getLang, getT } from "@/i18n/server";

export const dynamic = "force-dynamic";

type UniversityShopsPageProps = {
  params: Promise<{ university_uid: string }>;
};

type ShopRow = {
  shop_uid: string;
  owner_uid: string;
  shop_name: string;
  shop_location: string;
  shop_description: string;
  profile_photo_url: string | null;
  owner_username: string;
  followers_count: number;
  is_following: boolean;
};

type ImageRow = {
  shop_uid: string;
  image_url: string;
};

export async function generateMetadata({ params }: UniversityShopsPageProps): Promise<Metadata> {
  const { university_uid } = await params;
  const res = await pool.query(
    "SELECT university_name, description, logo_url FROM partner_university WHERE university_uid = $1 AND status = 'approved'",
    [university_uid],
  );
  const university = res.rows[0];
  const [t, lang] = await Promise.all([getT(), getLang()]);
  if (!university) return { title: `${t.titles.uniNotFound} - Nashwa` };
  return shareMeta({
    title: t.meta.uniTitle(university.university_name),
    description: university.description || t.meta.uniFallback(university.university_name),
    photo: null,
    path: `/university/${university_uid}`,
    lang,
  });
}

export default async function UniversityShopsPage({ params }: UniversityShopsPageProps) {
  const { university_uid } = await params;
  const { user } = await authMe();
  const currentUid = user?.uid ?? null;

  // Fetch university info including description and logo
  const uniRes = await pool.query(
    `SELECT university_uid, university_name, description, logo_url
     FROM partner_university
     WHERE university_uid = $1 AND status = 'approved'
     LIMIT 1`,
    [university_uid]
  );

  if ((uniRes.rowCount ?? 0) === 0) {
    notFound();
  }

  const university = uniRes.rows[0] as {
    university_uid: string;
    university_name: string;
    description: string | null;
    logo_url: string | null;
  };

  let shops: ShopRow[] = [];
  const shopImagesObj: Record<string, string[]> = {};

  try {
    const shopRes = await pool.query(
      `SELECT s.shop_uid,
              s.owner_uid,
              s.shop_name,
              s.shop_location,
              s.shop_description,
              s.profile_photo_url,
              u.username AS owner_username,
              COALESCE(fc.followers_count, 0)::int AS followers_count,
              CASE WHEN $2::text IS NOT NULL AND sf.user_uid IS NOT NULL THEN TRUE ELSE FALSE END AS is_following
       FROM shop s
       JOIN users u ON u.uid = s.owner_uid
       JOIN shop_join_university sju ON sju.shop_uid = s.shop_uid AND sju.status = 'approved'
       LEFT JOIN shop_follow sf ON sf.shop_uid = s.shop_uid AND sf.user_uid = $2
       LEFT JOIN LATERAL (
         SELECT COUNT(*)::int AS followers_count
         FROM shop_follow fs
         WHERE fs.shop_uid = s.shop_uid
       ) fc ON true
       WHERE s.status = 'approved' AND s.is_blocked = FALSE AND sju.university_uid = $1
       ORDER BY s.created_at DESC`,
      [university_uid, currentUid]
    );

    shops = shopRes.rows;

    if (shops.length > 0) {
      const imageRes = await pool.query(
        `SELECT ranked.shop_uid, ranked.image_url
         FROM (
           SELECT p.shop_uid,
                  pi.image_url,
                  ROW_NUMBER() OVER (PARTITION BY p.shop_uid ORDER BY pi.position ASC, pi.id ASC) AS rn
           FROM product p
           JOIN product_image pi ON pi.product_uid = p.product_uid
           WHERE p.shop_uid = ANY($1::text[]) AND p.status = 'active'
         ) ranked
         WHERE ranked.rn <= 4
         ORDER BY ranked.shop_uid, ranked.rn`,
        [shops.map((shop) => shop.shop_uid)]
      );

      for (const row of imageRes.rows as ImageRow[]) {
        if (!shopImagesObj[row.shop_uid]) {
          shopImagesObj[row.shop_uid] = [];
        }
        shopImagesObj[row.shop_uid].push(row.image_url);
      }
    }
  } catch (error) {
    console.error("Error loading university shops:", error);
  }

  // Feasts and carnivals happening here now or soon
  const eventRows: EventListItem[] = await pool.query(
    `SELECT e.event_uid, e.title, e.description, e.image_url, e.venue, e.start_at, e.ends_at, e.event_kind,
            COALESCE(pu.university_name, e.host_name) AS place,
            (SELECT COUNT(DISTINCT ep.shop_uid)::int FROM event_product ep JOIN product p ON p.product_uid = ep.product_uid AND p.status = 'active'
               WHERE ep.event_uid = e.event_uid AND ep.status = 'approved') AS stall_count,
            (SELECT COUNT(*)::int FROM event_product ep JOIN product p ON p.product_uid = ep.product_uid AND p.status = 'active'
               WHERE ep.event_uid = e.event_uid AND ep.status = 'approved') AS product_count,
            (SELECT COUNT(*)::int FROM event_interest ei WHERE ei.event_uid = e.event_uid) AS going_count
     FROM campus_event e
     JOIN partner_university pu ON pu.university_uid = e.university_uid
     LEFT JOIN shop s ON s.shop_uid = e.shop_uid
     WHERE e.university_uid = $1 AND e.is_active = TRUE AND e.ends_at > NOW() AND (s.shop_uid IS NULL OR s.is_blocked = FALSE)
     ORDER BY e.start_at ASC LIMIT 6`,
    [university_uid],
  ).then((r) => r.rows).catch(() => []);
  const [t, lang] = await Promise.all([getT(), getLang()]);
  const events = eventRows.length > 0 && (
    <section className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-bold leading-tight">{t.events.atThisPlace}</h2>
        <Link href={`/feasts-events?inst=${encodeURIComponent(university_uid)}`} className="shrink-0 text-sm text-brand hover:underline">{t.panel.seeAll}</Link>
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {eventRows.map((event) => <EventCard key={event.event_uid} event={event} t={t} locale={dateLocale(lang)} />)}
      </div>
    </section>
  );

  return (
    <div className="flex-1 min-w-0 min-h-0 overflow-y-auto custom-scrollbar">
      <UniversityShopsClient
        university={university}
        shops={shops}
        shopImages={shopImagesObj}
        currentUid={currentUid}
        events={events}
      />
    </div>
  );
}
