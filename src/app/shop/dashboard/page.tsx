import { getT } from "@/i18n/server";
import { redirect } from "next/navigation";
import pool from "@/database/pool";
import { blockOverdueShops } from "@/lib/platformFees";
import { authMe } from "@/app/(authentication)/lib/authMe";
import DashboardClient from "./DashboardClient";
import { pausedSql } from "@/lib/shopControls";
import { rateSql } from "@/lib/commission";

// The browser tab title, in the visitor's language
export async function generateMetadata() {
  const t = await getT();
  return { title: `${t.titles.dashboard} - Nashwa`};
}

export const dynamic = "force-dynamic";

export default async function ShopDashboardPage() {
  const { user, activeShopUid, clearCookies } = await authMe();

  if (clearCookies) {
    redirect("/api/clear-cookie");
  }

  if (!user) {
    redirect("/email");
  }

  if (!activeShopUid) {
    redirect("/profile");
  }

  // Fetch active shop details
  let shop = null;
  let products: Array<{
    product_uid: string;
    title: string;
    description: string | null;
    price: string;
    currency: string;
    image_url: string | null;
    inside_delivery_charge?: string | number | null;
    outside_delivery_charge?: string | number | null;
    free_on_campus_delivery?: boolean;
    reaction_count?: number;
    comment_count?: number;
  }> = [];
  let recentOrders: Array<{
    order_uid: string;
    customer_name: string;
    customer_email: string;
    customer_phone: string;
    note: string | null;
    delivery_address: string;
    city: string | null;
    postal_code: string | null;
    delivery_type: string;
    payment_method: string;
    subtotal: string;
    delivery_charge: string;
    total_amount: string;
    currency: string;
    status: string;
    created_at: string;
    items: Array<{
      id: number;
      product_uid: string;
      product_title: string;
      variant: string | null;
      unit_price: string;
      quantity: number;
      line_total: string;
    }>;
  }> = [];
  
  try {
    // Run blocking update check before loading stats
    await blockOverdueShops();

    const shopRes = await pool.query(
      `SELECT s.shop_uid, s.owner_uid, s.shop_name, s.shop_email, s.shop_phone, s.shop_location,
              s.shop_description, s.shop_bio, s.cover_photo_url, s.profile_photo_url,
              s.platform_debt, s.is_blocked, s.total_revenue,
              s.instagram_url, s.facebook_url,
              s.is_paused, s.pause_note, to_char(s.paused_until, 'YYYY-MM-DD') AS paused_until,
              ${pausedSql("s")} AS paused_now, ${rateSql("s")}::float AS fee_rate,
              pu.university_name, sju.status AS university_status
       FROM shop s
       LEFT JOIN shop_join_university sju ON sju.shop_uid = s.shop_uid
       LEFT JOIN partner_university pu ON pu.university_uid = sju.university_uid
       WHERE s.shop_uid = $1`,
      [activeShopUid]
    );

    if (shopRes.rowCount && shopRes.rowCount > 0) {
      shop = shopRes.rows[0];
    }

    const productsRes = await pool.query(
      `SELECT p.product_uid, p.title, p.description, p.price, p.currency,
              p.inside_delivery_charge, p.outside_delivery_charge, p.free_on_campus_delivery,
              p.original_price, p.discount_percent, p.product_type, p.status, p.removed_reason, p.variants, p.category, p.product_details,
              p.stock_count,
              COALESCE((SELECT json_agg(pi.image_url ORDER BY pi.position ASC, pi.id ASC) FROM product_image pi WHERE pi.product_uid = p.product_uid), '[]') AS image_urls,
              (
                SELECT pi.image_url
                FROM product_image pi
                WHERE pi.product_uid = p.product_uid
                ORDER BY pi.position ASC, pi.id ASC
                LIMIT 1
              ) AS image_url,
              (
                SELECT COUNT(*)::int
                FROM product_reaction pr
                WHERE pr.product_uid = p.product_uid
              ) AS reaction_count,
              (
                SELECT COUNT(*)::int
                FROM product_comment pc
                WHERE pc.product_uid = p.product_uid
              ) AS comment_count
       FROM product p
       -- also the ones hidden for a check or taken down by Nashwa, so the seller knows why
       WHERE p.shop_uid = $1
         AND (p.status IN ('active', 'hidden', 'event_pending', 'under_review') OR (p.status = 'removed' AND p.removed_by = 'admin'))
       -- products that need the seller's attention come first
       ORDER BY (p.status IN ('under_review', 'removed')) DESC, p.created_at DESC`,
      [activeShopUid]
    );

    products = productsRes.rows;

    const ordersRes = await pool.query(
      `SELECT o.order_uid, o.buyer_uid, o.customer_name, o.customer_email, o.customer_phone, o.note,
              o.delivery_address, o.city, o.postal_code, o.delivery_type, o.payment_method,
              o.subtotal, o.delivery_charge, o.total_amount, o.currency, o.status, o.created_at,
              COALESCE(
                (SELECT json_agg(to_jsonb(ori) || jsonb_build_object('image_url', (SELECT pi.image_url FROM product_image pi WHERE pi.product_uid = ori.product_uid ORDER BY pi.position ASC, pi.id ASC LIMIT 1)) ORDER BY ori.id)
                 FROM order_request_item ori
                 WHERE ori.order_uid = o.order_uid),
                '[]'
              ) AS items
       FROM order_request o
       WHERE o.shop_uid = $1
       ORDER BY o.created_at DESC`,
      [activeShopUid],
    );

    recentOrders = ordersRes.rows;
  } catch (error) {
    console.error("Error fetching shop for dashboard:", error);
  }

  if (!shop || shop.owner_uid !== user.uid) {
    redirect("/profile");
  }

  return (
    <DashboardClient
      shop={shop}
      user={user}
      products={products}
      recentOrders={recentOrders}
      paymentInfo={process.env.PLATFORM_PAYMENT_INFO || null}
    />
  );
}
