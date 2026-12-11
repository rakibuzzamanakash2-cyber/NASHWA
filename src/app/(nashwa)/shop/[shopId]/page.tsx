import { pausedSql } from "@/lib/shopControls";
import type { ComponentProps } from "react";
import Link from "next/link";
import pool from "@/database/pool";
import { authMe } from "@/app/(authentication)/lib/authMe";
import ShopProfileLeft from "./ShopProfileLeft";
import ShopProductsClient from "./ShopProductsClient";
import SiteFooter from "@/components/SiteFooter";
import type { Metadata } from "next";
import { shareMeta } from "@/lib/shareMeta";
import { getLang, getT } from "@/i18n/server";

export const dynamic = "force-dynamic";

interface ShopProfileProps {
  params: Promise<{ shopId: string }>;
}

// The shop's name, about text and photo when its link is shared
export async function generateMetadata({ params }: ShopProfileProps): Promise<Metadata> {
  const { shopId } = await params;
  const res = await pool.query(
    `SELECT s.shop_name, s.shop_bio, s.shop_description, s.cover_photo_url, s.profile_photo_url, pu.university_name
     FROM shop s
     LEFT JOIN shop_join_university sju ON sju.shop_uid = s.shop_uid AND sju.status = 'approved'
     LEFT JOIN partner_university pu ON pu.university_uid = sju.university_uid
     WHERE s.shop_uid = $1 AND s.status = 'approved'`,
    [shopId],
  );
  const shop = res.rows[0];
  // A missing shop shows a friendly page, but search engines must not list it
  const [t, lang] = await Promise.all([getT(), getLang()]);
  if (!shop) return { title: `${t.titles.shopNotFound} - Nashwa`, robots: { index: false } };
  return shareMeta({
    title: shop.shop_name,
    // The shop's own words, in whatever language the seller wrote them
    description: shop.shop_bio || shop.shop_description || t.meta.shopFallback(shop.university_name ?? null),
    photo: shop.cover_photo_url || shop.profile_photo_url,
    path: `/shop/${shopId}`,
    lang,
  });
}

export default async function ShopProfilePage({ params }: ShopProfileProps) {
  const { shopId } = await params;
  const { user } = await authMe();

  let shop: ComponentProps<typeof ShopProfileLeft>["shop"] | null = null;
  let products: ComponentProps<typeof ShopProductsClient>["products"] = [];
  let userFollowedShops: string[] = [];
  let userSavedProducts: string[] = [];
  let userReactedProducts: string[] = [];

  try {
    // Query shop details, including new social media links and rating/posts counts
    const shopRes = await pool.query(
      `SELECT s.shop_uid, s.owner_uid, s.shop_name, s.shop_email, s.shop_phone, s.shop_location, s.shop_description, s.shop_bio, s.created_at,
              s.cover_photo_url, s.profile_photo_url, s.instagram_url, s.facebook_url, s.avg_rating,
              ${pausedSql("s")} AS paused_now, s.pause_note, to_char(s.paused_until, 'YYYY-MM-DD') AS paused_until,
              pu.university_name,
              u.username as owner_username, u.email as owner_email,
              COALESCE(fc.followers_count, 0)::int AS followers_count,
              CASE WHEN $2::text IS NOT NULL AND sf.user_uid IS NOT NULL THEN TRUE ELSE FALSE END AS is_following,
              (SELECT COUNT(*)::int FROM product_review pr JOIN product p ON pr.product_uid = p.product_uid WHERE p.shop_uid = s.shop_uid) AS rating_count,
              (SELECT COUNT(*)::int FROM product WHERE shop_uid = s.shop_uid AND status = 'active') AS posts_count,
              COALESCE((SELECT SUM(sold_count)::int FROM product WHERE shop_uid = s.shop_uid), 0) AS items_sold_count
       FROM shop s
       JOIN users u ON s.owner_uid = u.uid
       LEFT JOIN shop_join_university sju ON sju.shop_uid = s.shop_uid AND sju.status = 'approved'
       LEFT JOIN partner_university pu ON pu.university_uid = sju.university_uid
       LEFT JOIN shop_follow sf ON sf.shop_uid = s.shop_uid AND sf.user_uid = $2
       LEFT JOIN LATERAL (
         SELECT COUNT(*)::int AS followers_count
         FROM shop_follow fs
         WHERE fs.shop_uid = s.shop_uid
       ) fc ON true
       WHERE s.shop_uid = $1 AND s.status = 'approved'`,
      [shopId, user?.uid ?? null]
    );

    if (shopRes.rowCount && shopRes.rowCount > 0) {
      shop = shopRes.rows[0];
    }

    const productsRes = await pool.query(
      `SELECT p.product_uid, p.title, p.description, p.price, p.original_price,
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
       WHERE p.shop_uid = $1 AND p.status = 'active' AND s.is_blocked = FALSE
       ORDER BY p.created_at DESC`,
      [shopId]
    );

    products = productsRes.rows;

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
  } catch (error) {
    console.error("Error fetching shop profile:", error);
  }

  if (!shop) {
    const t = await getT();
    return (
      <div className="flex-1 bg-page flex flex-col items-center justify-center p-6 text-center">
        <div className="max-w-md bg-white border border-line p-8 shadow-sm rounded-lg">
          <h2 className="text-xl font-medium text-[#1a1a1a] mb-2">{t.shop.notFound}</h2>
          <p className="text-sm text-muted mb-6">
            {t.shop.notFoundText}
          </p>
          <Link
            href="/"
            className="px-5 py-2.5 bg-brand text-white text-xs font-medium hover:bg-white hover:text-brand border border-brand transition-all duration-300 rounded-lg"
          >
            {t.shop.backHome}
          </Link>
        </div>
      </div>
    );
  }

  const canFollow = Boolean(user?.uid);

  return (
    <div className="flex-1 bg-page flex flex-col items-center justify-start min-h-0 overflow-y-auto md:py-5 md:px-4 custom-scrollbar">
      <div className="max-w-6xl w-full flex flex-col lg:flex-row gap-2.5 md:gap-5 items-start">
        
        {/* Left Section: Info Panel (w-120 = 480px on desktop) */}
        <div className="w-full lg:w-96 xl:w-[440px] shrink-0">
          <ShopProfileLeft
            shop={shop}
            currentUser={user ? { uid: user.uid, username: user.username } : null}
            canFollow={canFollow}
          />
        </div>

        {/* Right Section: Products Stream */}
        <div className="flex-1 w-full min-w-0">
          <ShopProductsClient
            products={products}
            currentUserId={user ? user.uid : null}
            currentUserRole={user ? user.role : null}
            initialFollowedShops={userFollowedShops}
            initialSavedProducts={userSavedProducts}
            initialReactedProducts={userReactedProducts}
          />
        </div>

      </div>
      <div className="max-w-6xl w-full px-2 md:px-0">
        <SiteFooter />
      </div>
    </div>
  );
}
