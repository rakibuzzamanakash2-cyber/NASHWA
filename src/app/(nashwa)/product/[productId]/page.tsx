import type { ComponentProps } from "react";
import pool from "@/database/pool";
import { authMe } from "@/app/(authentication)/lib/authMe";
import { notFound, unstable_rethrow } from "next/navigation";
import type { Metadata } from "next";
import { taka } from "@/lib/taka";
import { shareMeta } from "@/lib/shareMeta";
import ProductDetailsClient from "./ProductDetailsClient";
import { pausedSql } from "@/lib/shopControls";
import SiteFooter from "@/components/SiteFooter";
import { getLang, getT } from "@/i18n/server";

export const dynamic = "force-dynamic";

// The title, text and photo people see when the link is shared
export async function generateMetadata({ params }: { params: Promise<{ productId: string }> }): Promise<Metadata> {
  const { productId } = await params;
  const res = await pool.query(
    `SELECT p.title, p.description, p.price, s.shop_name,
            (SELECT pi.image_url FROM product_image pi WHERE pi.product_uid = p.product_uid ORDER BY pi.position ASC, pi.id ASC LIMIT 1) AS image_url
     FROM product p
     JOIN shop s ON s.shop_uid = p.shop_uid
     WHERE p.product_uid = $1 AND p.status = 'active' AND s.status = 'approved' AND s.is_blocked = FALSE`,
    [productId],
  );
  const product = res.rows[0];
  if (!product) return { title: "Nashwa" };
  const [t, lang] = await Promise.all([getT(), getLang()]);

  return shareMeta({
    title: `${product.title}, ${taka(product.price)}`,
    // The seller's own words, in whatever language they wrote them
    description: product.description || t.meta.productFallback(product.shop_name),
    photo: product.image_url,
    path: `/product/${productId}`,
    lang,
  });
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  const { productId } = await params;
  const { user } = await authMe();

  let product: ComponentProps<typeof ProductDetailsClient>["product"] | null = null;
  let imageList: string[] = [];
  let initialIsFollowing = false;

  try {
    // Fetch product detail along with shop information
    const productRes = await pool.query(
      `SELECT p.product_uid, p.title, p.description, p.price, p.original_price,
              p.discount_percent, p.currency, p.category, p.product_type,
              p.inside_delivery_charge, p.outside_delivery_charge, p.free_on_campus_delivery,
              p.sold_count, p.avg_rating, p.variants, p.product_details, p.stock_count,
              ${pausedSql("s")} AS shop_paused, s.pause_note AS shop_pause_note,
              to_char(s.paused_until, 'YYYY-MM-DD') AS shop_paused_until,
              s.shop_uid, s.shop_name, s.shop_location, s.profile_photo_url AS shop_profile_photo_url, s.owner_uid,
              pu.university_name AS shop_university_name
       FROM product p
       JOIN shop s ON s.shop_uid = p.shop_uid
       LEFT JOIN shop_join_university sju ON sju.shop_uid = s.shop_uid AND sju.status = 'approved'
       LEFT JOIN partner_university pu ON pu.university_uid = sju.university_uid
       WHERE p.product_uid = $1 AND p.status = 'active' AND s.status = 'approved'
         AND (s.is_blocked = FALSE OR s.owner_uid = $2)`,
      [productId, user?.uid ?? null]
    );

    if (productRes.rowCount === 0) {
      notFound();
    }

    product = productRes.rows[0];

    // Fetch product images
    const imagesRes = await pool.query(
      "SELECT image_url FROM product_image WHERE product_uid = $1 ORDER BY position ASC, id ASC",
      [productId]
    );
    const images = imagesRes.rows.map((img) => img.image_url);

    // If no images returned, fall back to main image_url if any
    imageList = images.length > 0 ? images : [];

    // Check if user is following the shop
    if (user) {
      const followRes = await pool.query(
        "SELECT 1 FROM shop_follow WHERE shop_uid = $1 AND user_uid = $2",
        [productRes.rows[0].shop_uid, user.uid]
      );
      initialIsFollowing = (followRes.rowCount ?? 0) > 0;
    }
  } catch (err) {
    // Let "not found" pass through; only real errors are logged
    unstable_rethrow(err);
    console.error("Product detail page error:", err);
    notFound();
  }

  if (!product) {
    notFound();
  }

  return (
    <div className="h-full overflow-y-auto custom-scrollbar w-full pt-1 px-1 md:py-5 md:px-4">
      <div className="max-w-6xl mx-auto">
        <ProductDetailsClient
          key={product.product_uid}
          product={product}
          images={imageList}
          currentUserId={user?.uid || null}
          currentUserRole={user?.role || null}
          initialIsFollowing={initialIsFollowing}
        />
        <SiteFooter />
      </div>
    </div>
  );
}
