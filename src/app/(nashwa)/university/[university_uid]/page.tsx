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
import { countMembers, getMembership } from "@/lib/campusMember";
import CampusMembership from "@/components/campus/CampusMembership";
import CampusTabs, { type CampusTab } from "./CampusTabs";
import ProductTile, { PRODUCT_GRID } from "@/components/ProductTile";
import { EmptyState } from "@/components/PageShell";
import CommunityBoard from "@/components/community/CommunityBoard";
import { loadBoard, postingShop } from "@/lib/community";
import { moderationQueue, moderatorOf } from "@/lib/communityModeration";

export const dynamic = "force-dynamic";

type UniversityShopsPageProps = {
  params: Promise<{ university_uid: string }>;
  searchParams: Promise<{ tab?: string }>;
};

const TABS: CampusTab[] = ["shops", "products", "events", "board"];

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

export default async function UniversityShopsPage({ params, searchParams }: UniversityShopsPageProps) {
  const { university_uid } = await params;
  const { tab: tabParam } = await searchParams;
  const tab: CampusTab = TABS.includes(tabParam as CampusTab) ? (tabParam as CampusTab) : "shops";
  const { user, activeShopUid } = await authMe();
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
  const [t, lang, membership, members] = await Promise.all([
    getT(),
    getLang(),
    getMembership(currentUid),
    countMembers(university_uid).catch(() => ({ members: 0, verified: 0 })),
  ]);

  // Products from this campus's shops, for the Products tab
  type CampusProduct = { product_uid: string; title: string; price: string; shop_name: string; image_url: string | null };
  const products: CampusProduct[] = tab !== "products" ? [] : await pool.query(
    `SELECT p.product_uid, p.title, p.price, s.shop_name,
            (SELECT pi.image_url FROM product_image pi WHERE pi.product_uid = p.product_uid ORDER BY pi.position ASC, pi.id ASC LIMIT 1) AS image_url
     FROM product p
     JOIN shop s ON s.shop_uid = p.shop_uid
     JOIN shop_join_university sju ON sju.shop_uid = s.shop_uid AND sju.status = 'approved'
     WHERE sju.university_uid = $1 AND s.status = 'approved' AND s.is_blocked = FALSE AND p.status = 'active'
     ORDER BY p.created_at DESC
     LIMIT 60`,
    [university_uid],
  ).then((r) => r.rows).catch(() => []);

  const community = (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-muted">{t.campus.memberCount(members.members, members.verified)}</p>
      <CampusMembership universityUid={university_uid} signedIn={Boolean(user)} membership={membership} />
    </div>
  );

  const tabs = (
    <CampusTabs
      universityUid={university_uid}
      active={tab}
      tabs={[
        { id: "shops", label: t.campus.tabShops, count: shops.length },
        { id: "products", label: t.campus.tabProducts },
        { id: "events", label: t.campus.tabEvents, count: eventRows.length },
        { id: "board", label: t.campus.tabBoard },
      ]}
    />
  );

  let section: React.ReactNode = undefined;
  if (tab === "board") {
    const [page, shop, modCampus] = await Promise.all([
      loadBoard({ board: university_uid, viewerUid: currentUid }).catch(() => ({ posts: [], hasMore: false })),
      user ? postingShop(user.uid, activeShopUid) : null,
      moderatorOf(currentUid),
    ]);
    const moderates = modCampus === university_uid;
    const waiting = moderates ? (await moderationQueue(university_uid).catch(() => [])).length : 0;
    const posting = !user
      ? ({ allowed: false, reason: "signIn" } as const)
      : membership?.university_uid !== university_uid
        ? ({ allowed: false, reason: "join" } as const)
        : ({ allowed: true, asShop: Boolean(shop) } as const);
    section = (
      <div className="w-full max-w-2xl">
        <CommunityBoard
          board={university_uid}
          initialPosts={page.posts}
          initialHasMore={page.hasMore}
          viewerUid={currentUid}
          posting={posting}
          moderation={moderates ? { campus: university_uid, waiting } : null}
          joinAction={<CampusMembership universityUid={university_uid} signedIn membership={membership} />}
        />
      </div>
    );
  } else if (tab === "products") {
    section = products.length === 0 ? (
      <EmptyState title={t.campus.noProducts} text={t.lists.noShopsHereText} />
    ) : (
      <div className={PRODUCT_GRID}>
        {products.map((product) => <ProductTile key={product.product_uid} product={product} />)}
      </div>
    );
  } else if (tab === "events") {
    section = eventRows.length === 0 ? (
      <EmptyState title={t.campus.noEvents} text={t.campus.noEventsText} />
    ) : (
      <section className="flex flex-col gap-3">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {eventRows.map((event) => <EventCard key={event.event_uid} event={event} t={t} locale={dateLocale(lang)} />)}
        </div>
        <Link href={`/feasts-events?inst=${encodeURIComponent(university_uid)}`} className="w-fit text-sm text-brand hover:underline">{t.panel.seeAll}</Link>
      </section>
    );
  }

  return (
    <div className="flex-1 min-w-0 min-h-0 overflow-y-auto custom-scrollbar">
      <UniversityShopsClient
        university={university}
        shops={shops}
        shopImages={shopImagesObj}
        currentUid={currentUid}
        community={community}
        tabs={tabs}
      >
        {section}
      </UniversityShopsClient>
    </div>
  );
}
