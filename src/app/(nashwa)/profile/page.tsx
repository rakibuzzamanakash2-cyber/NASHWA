import { getT } from "@/i18n/server";
import { redirect } from "next/navigation";
import pool from "@/database/pool";
import { authMe } from "@/app/(authentication)/lib/authMe";
import ProfileClient from "./ProfileClient";
import { getMembership } from "@/lib/campusMember";
import { getLang } from "@/i18n/server";
import { dateLocale } from "@/i18n/types";

// The browser tab title, in the visitor's language
export async function generateMetadata() {
  const t = await getT();
  return { title: `${t.titles.profile} - Nashwa`};
}

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const { user } = await authMe();
  if (!user) {
    redirect("/email");
  }

  // A database error shows the error page instead of signing the user out
  const [data, membership] = await Promise.all([loadProfile(user.uid, user.sessionId), getMembership(user.uid)]);
  if (!data) {
    redirect("/email");
  }

  return (
    <div className="flex-1 bg-page overflow-y-auto custom-scrollbar md:py-5 md:px-4 flex justify-center items-start min-h-0 min-w-0">
      <div className="max-w-6xl w-full">
        <ProfileClient
          initialUser={data.userProfile}
          initialShops={data.ownedShops}
          orders={data.orders}
          sessions={data.sessions}
          hasPasswordInitially={data.hasPasswordInitially}
          initialReviews={data.userReviews}
          campus={membership && {
            university_uid: membership.university_uid,
            name: membership.short_name || membership.university_name,
            verified: membership.verify_status === "verified",
          }}
        />
      </div>
    </div>
  );
}

// Everything the profile page shows, or null if the account is gone
async function loadProfile(uid: string, sessionId: string | undefined) {
  // 1. Fetch user account information
  const userRes = await pool.query(
    `SELECT uid, username, email, phone, role, profile_photo_url, cover_photo_url, password_hash, created_at
     FROM users
     WHERE uid = $1`,
    [uid]
  );

  if (userRes.rowCount === 0) return null;

  const userData = userRes.rows[0];
  const joinedAt = new Date(userData.created_at).toLocaleDateString(dateLocale(await getLang()), {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const userProfile = {
    uid: userData.uid,
    username: userData.username,
    email: userData.email,
    phone: userData.phone || null,
    role: userData.role,
    profile_photo_url: userData.profile_photo_url || null,
    cover_photo_url: userData.cover_photo_url || null,
    joinedAt,
    sessionId: sessionId || "",
  };

  const hasPasswordInitially = userData.password_hash !== null;

  // 2. Fetch owned shops
  const ownedShopsRes = await pool.query(
    `SELECT shop_uid, shop_name, status, profile_photo_url
     FROM shop
     WHERE owner_uid = $1`,
    [uid]
  );
  const ownedShops = ownedShopsRes.rows;

  // 4. Fetch orders placed by this user (purchases) along with order items
  const ordersRes = await pool.query(
    `SELECT o.order_uid, o.shop_uid, o.customer_name, o.customer_email, o.customer_phone,
            o.delivery_address, o.city, o.postal_code, o.note, o.delivery_type, o.payment_method,
            o.subtotal, o.delivery_charge, o.total_amount, o.status, o.created_at,
            s.shop_name, s.profile_photo_url AS shop_photo,
            COALESCE((
              SELECT json_agg(to_jsonb(ori) || jsonb_build_object('image_url', (SELECT pi.image_url FROM product_image pi WHERE pi.product_uid = ori.product_uid ORDER BY pi.position ASC, pi.id ASC LIMIT 1)) ORDER BY ori.id)
              FROM order_request_item ori
              WHERE ori.order_uid = o.order_uid
            ), '[]') AS items
     FROM order_request o
     JOIN shop s ON s.shop_uid = o.shop_uid
     WHERE o.buyer_uid = $1
     ORDER BY o.created_at DESC`,
    [uid]
  );
  const orders = ordersRes.rows;

  // 5. Fetch active session history
  const sessionsRes = await pool.query(
    `SELECT session_id, device_type, device_ip, browser_name, os_name, created_at, expires_at
     FROM session
     WHERE user_uid = $1 AND is_revoked = FALSE AND expires_at > NOW()
     ORDER BY created_at DESC`,
    [uid]
  );
  const sessions = sessionsRes.rows;

  // Fetch user's reviews
  const reviewsRes = await pool.query(
    `SELECT r.product_uid, r.rating, r.review_text, r.created_at, p.title AS product_title, s.shop_name,
            (SELECT pi.image_url FROM product_image pi WHERE pi.product_uid = p.product_uid ORDER BY pi.position ASC, pi.id ASC LIMIT 1) AS image_url
     FROM product_review r
     JOIN product p ON p.product_uid = r.product_uid
     JOIN shop s ON s.shop_uid = p.shop_uid
     WHERE r.user_uid = $1
     ORDER BY r.created_at DESC`,
    [uid]
  );
  const userReviews = reviewsRes.rows;

  return { userProfile, ownedShops, orders, sessions, hasPasswordInitially, userReviews };
}
