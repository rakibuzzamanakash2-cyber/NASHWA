import type { ComponentProps } from "react";
import pool from "@/database/pool";
import { authMe } from "@/app/(authentication)/lib/authMe";
import HomeFeedClient from "./home/HomeFeedClient";
import FeastEventsPanel from "./home/FeastEventsPanel";
import WelcomeStrip from "./home/WelcomeStrip";
import TopShopsPanel from "./home/TopShopsPanel";
import type { Metadata } from "next";
import { getLang, getT } from "@/i18n/server";
import { languageLinks } from "@/lib/shareMeta";
import { getCampus, campusLabel } from "@/lib/campus";
import CampusChip from "@/components/campus/CampusChip";
import InstallPrompt from "./home/InstallPrompt";

export const dynamic = "force-dynamic";
// The tab title and search text, in the visitor's language
export async function generateMetadata(): Promise<Metadata> {
  const [t, lang] = await Promise.all([getT(), getLang()]);
  return { title: t.meta.siteTitle, description: t.meta.homeDescription, alternates: languageLinks("/", lang) };
}

export default async function Homepage() {
  const [{ user }, campus] = await Promise.all([authMe(), getCampus()]);

  let shops: ComponentProps<typeof TopShopsPanel>["shops"] = [];
  let events: ComponentProps<typeof FeastEventsPanel>["events"] = [];
  let communities: ComponentProps<typeof HomeFeedClient>["communities"] = [];
  let initialProducts: ComponentProps<typeof HomeFeedClient>["initialProducts"] = [];
  let userFollowedShops: string[] = [];
  let userSavedProducts: string[] = [];
  let userReactedProducts: string[] = [];

  try {
    const [shopsRes, eventsRes, comRes, productsRes] = await Promise.all([
      pool.query(`
        SELECT s.shop_uid, s.shop_name, s.shop_location, s.profile_photo_url,
               s.avg_rating, s.follower_count, pu.university_name,
               u.username AS owner_name
        FROM shop s
        JOIN users u ON s.owner_uid = u.uid
        LEFT JOIN shop_join_university sju ON sju.shop_uid = s.shop_uid AND sju.status = 'approved'
        LEFT JOIN partner_university pu ON pu.university_uid = sju.university_uid
        WHERE s.status = 'approved' AND s.is_blocked = FALSE
        ORDER BY s.follower_count DESC NULLS LAST, s.avg_rating DESC NULLS LAST
        LIMIT 8
      `),
      pool.query(`
        SELECT event_uid, title, description, image_url, venue, start_at, ends_at
        FROM campus_event
        WHERE ends_at > NOW() AND is_active = TRUE
        ORDER BY start_at ASC
        LIMIT 4
      `),
      pool.query(`
        -- the filter only offers places that have shops to show
        SELECT pu.university_uid, pu.university_name, pu.logo_url
        FROM partner_university pu
        WHERE pu.status = 'approved'
          AND EXISTS (SELECT 1 FROM shop_join_university j JOIN shop s ON s.shop_uid = j.shop_uid
                      WHERE j.university_uid = pu.university_uid AND j.status = 'approved'
                        AND s.status = 'approved' AND s.is_blocked = FALSE)
        ORDER BY pu.university_name ASC
      `),
      pool.query(`
        SELECT p.product_uid, p.title, p.description, p.price, p.original_price,
               p.discount_percent, p.currency, p.category, p.product_type,
               p.inside_delivery_charge, p.outside_delivery_charge, p.free_on_campus_delivery,
               p.sold_count, p.like_count, p.avg_rating, p.variants, p.created_at, p.stock_count,
               (SELECT pi.image_url FROM product_image pi WHERE pi.product_uid = p.product_uid ORDER BY pi.position ASC, pi.id ASC LIMIT 1) AS image_url,
               COALESCE((SELECT json_agg(pi.image_url ORDER BY pi.position ASC, pi.id ASC) FROM product_image pi WHERE pi.product_uid = p.product_uid), '[]') AS image_urls,
               (SELECT COUNT(*)::int FROM product_comment pc WHERE pc.product_uid = p.product_uid) AS comment_count,
               s.shop_uid, s.shop_name, s.shop_location, s.profile_photo_url AS shop_profile_photo_url,
               s.avg_rating AS shop_avg_rating, s.is_blocked AS shop_blocked,
               pu.university_name AS shop_university_name,
               ep.status AS event_status
        FROM product p
        JOIN shop s ON s.shop_uid = p.shop_uid
        LEFT JOIN shop_join_university sju ON sju.shop_uid = s.shop_uid AND sju.status = 'approved'
        LEFT JOIN partner_university pu ON pu.university_uid = sju.university_uid
        LEFT JOIN event_product ep ON ep.product_uid = p.product_uid
        WHERE s.status = 'approved' AND s.is_blocked = FALSE
          AND p.status = 'active'
          -- with a campus picked, the feed opens on that campus's products
          AND ($1::text IS NULL OR sju.university_uid = $1)
        ORDER BY p.created_at DESC
        LIMIT 20
      `, [campus?.university_uid ?? null]),
    ]);
    shops = shopsRes.rows;
    events = eventsRes.rows;
    communities = comRes.rows;
    initialProducts = productsRes.rows;

    if (user) {
      const [followRes, saveRes, reactRes] = await Promise.all([
        pool.query(`SELECT shop_uid FROM shop_follow WHERE user_uid = $1`, [user.uid]),
        pool.query(`SELECT product_uid FROM product_save WHERE user_uid = $1`, [user.uid]),
        pool.query(`SELECT product_uid FROM product_reaction WHERE user_uid = $1`, [user.uid]),
      ]);
      userFollowedShops = followRes.rows.map((r) => r.shop_uid);
      userSavedProducts = saveRes.rows.map((r) => r.product_uid);
      userReactedProducts = reactRes.rows.map((r) => r.product_uid);
    }
  } catch (err) {
    console.error("Homepage data error:", err);
  }

  return (
    <div className="flex flex-1 min-h-0 overflow-hidden gap-4">
      {/* Left sidebar. With only one or two shops a "top shops" list looks
          empty, so the feed gets the space until there are more. */}
      {shops.length >= 3 && (
        <aside className="hidden xl:flex w-90 2xl:w-110 shrink-0 min-h-0 flex-col gap-4">
          <TopShopsPanel shops={shops} userId={user?.uid || null} followedShops={userFollowedShops} />
        </aside>
      )}
      <div className="flex-1 min-w-0 flex flex-col gap-4">
        <HomeFeedClient
          // a new campus starts the feed over on its tab
          key={campus?.university_uid ?? "all"}
          initialProducts={initialProducts}
          communities={communities}
          currentUserId={user?.uid || null}
          currentUserRole={user?.role || null}
          initialFollowedShops={userFollowedShops}
          initialSavedProducts={userSavedProducts}
          initialReactedProducts={userReactedProducts}
          intro={
            <div className="flex flex-col gap-2.5">
              {!user && <WelcomeStrip />}
              <InstallPrompt />
              <CampusChip campus={campus} />
            </div>
          }
          campus={campus ? { university_uid: campus.university_uid, label: campusLabel(campus), name: campus.university_name } : null}
        />
      </div>

      {/* Right sidebar */}
      <aside className="hidden lg:flex w-80 xl:w-90 2xl:w-110 shrink-0 min-h-0 flex-col gap-4">
        <FeastEventsPanel events={events} />
      </aside>
    </div>
  );
}
