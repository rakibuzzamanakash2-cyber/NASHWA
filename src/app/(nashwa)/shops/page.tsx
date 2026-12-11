import PageShell, { EmptyState } from "@/components/PageShell";
import pool from "@/database/pool";
import { authMe } from "@/app/(authentication)/lib/authMe";
import FollowShopButton from "@/components/FollowShopButton";
import { Search } from "@mynaui/icons-react";
import Photo from "@/components/Photo";
import Link from "next/link";
import { getT } from "@/i18n/server";

// The browser tab title, in the visitor's language
export async function generateMetadata() {
  const t = await getT();
  return { title: `${t.titles.shops} - Nashwa`, description: "Browse student entrepreneur shops on Nashwa." };
}

export const dynamic = "force-dynamic";

type ShopRow = {
  shop_uid: string;
  owner_uid: string;
  shop_name: string;
  shop_location: string;
  shop_description: string;
  cover_photo_url: string | null;
  profile_photo_url: string | null;
  university_uid: string | null;
  university_name: string | null;
  owner_name: string;
  product_count: number;
  follower_count: number;
  is_following: boolean;
};

export default async function ShopsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const t = await getT();
  const { user } = await authMe();
  const { q = "" } = await searchParams;

  let shops: ShopRow[] = [];

  try {
    const currentUid = user?.uid ?? null;

    let queryText = `
      SELECT s.shop_uid,
             s.owner_uid,
             s.shop_name,
             s.shop_location,
             s.shop_description,
             s.cover_photo_url,
             s.profile_photo_url,
             s.avg_rating,
             s.follower_count,
             sju.university_uid,
             pu.university_name,
             u.username AS owner_name,
             COALESCE(pc.product_count, 0)::int AS product_count,
             CASE WHEN $1::text IS NOT NULL AND sf.user_uid IS NOT NULL THEN TRUE ELSE FALSE END AS is_following
      FROM shop s
      JOIN users u ON u.uid = s.owner_uid
      LEFT JOIN shop_join_university sju ON sju.shop_uid = s.shop_uid AND sju.status = 'approved'
      LEFT JOIN partner_university pu ON pu.university_uid = sju.university_uid
      LEFT JOIN shop_follow sf ON sf.shop_uid = s.shop_uid AND sf.user_uid = $1
      LEFT JOIN LATERAL (
        SELECT COUNT(*)::int AS product_count
        FROM product p
        WHERE p.shop_uid = s.shop_uid AND p.status = 'active'
      ) pc ON true
      WHERE s.status = 'approved' AND s.is_blocked = FALSE
    `;

    const params: unknown[] = [currentUid];

    if (q.trim()) {
      queryText += ` AND (s.shop_name ILIKE $2 OR s.shop_description ILIKE $2 OR pu.university_name ILIKE $2 OR u.username ILIKE $2)`;
      params.push(`%${q}%`);
    }

    const shopRes = await pool.query(queryText, params);
    shops = shopRes.rows;

    // Sort: Followed shops first, then suggested (unfollowed) shops
    shops.sort((a, b) => {
      if (a.is_following && !b.is_following) return -1;
      if (!a.is_following && b.is_following) return 1;
      return b.follower_count - a.follower_count;
    });

  } catch (error) {
    console.error("Error fetching shops page data:", error);
  }

  const followedShops = shops.filter((s) => s.is_following);
  const suggestedShops = shops.filter((s) => !s.is_following);
  const canFollow = !!user;

  return (
    <PageShell
      title={t.lists.shopsTitle}
      text={t.lists.shopsText}
      action={
        <form className="w-full sm:w-72" action="/shops" method="get">
          <label className="flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-2 focus-within:border-brand">
            <Search size={16} className="text-muted shrink-0" />
            <input
              name="q"
              defaultValue={q}
              aria-label={t.lists.searchShops}
              placeholder={t.lists.searchShopsPlaceholder}
              className="w-full bg-transparent outline-none text-sm"
            />
          </label>
        </form>
      }
    >
      {followedShops.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-bold">{t.lists.shopsYouFollow}</h2>
          <ShopGrid shops={followedShops} canFollow={canFollow} />
        </section>
      )}

      {suggestedShops.length > 0 && (
        <section className="flex flex-col gap-3">
          {followedShops.length > 0 && <h2 className="text-lg font-bold">{t.lists.moreShops}</h2>}
          <ShopGrid shops={suggestedShops} canFollow={canFollow} />
        </section>
      )}

      {shops.length === 0 && (
        <EmptyState
          title={q ? t.lists.noShopMatch(q) : t.lists.noShops}
          text={q ? t.lists.noShopMatchText : t.lists.noShopsText}
        >
          {q && <Link href="/shops" className="text-sm font-semibold text-brand hover:underline">{t.lists.seeAllShops}</Link>}
        </EmptyState>
      )}
    </PageShell>
  );
}

async function ShopGrid({ shops, canFollow }: { shops: ShopRow[]; canFollow: boolean }) {
  const t = await getT();
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
      {shops.map((shop) => (
        <article key={shop.shop_uid} className="card flex gap-3 p-3.5 min-w-0">
          <Link href={`/shop/${shop.shop_uid}`} tabIndex={-1} aria-hidden="true" className="relative h-18 w-18 shrink-0 overflow-hidden rounded-lg bg-brand/10 text-brand flex items-center justify-center font-bold text-3xl">
            <Photo src={shop.profile_photo_url} alt="" fill sizes="72px" className="object-cover" fallback={shop.shop_name[0]?.toUpperCase()} />
          </Link>

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <Link href={`/shop/${shop.shop_uid}`} className="block truncate text-base font-bold leading-tight hover:text-brand">
                  {shop.shop_name}
                </Link>
                <p className="truncate text-2xs text-muted">{shop.university_name || shop.shop_location}</p>
              </div>
              <FollowShopButton shopUid={shop.shop_uid} initialIsFollowing={shop.is_following} canFollow={canFollow} className="shrink-0" />
            </div>
            <p className="mt-1.5 line-clamp-2 text-xs">{shop.shop_description}</p>
            <p className="mt-1.5 text-2xs text-muted">
              {t.lists.shopCounts(shop.product_count, shop.follower_count)}
            </p>
          </div>
        </article>
      ))}
    </div>
  );
}
