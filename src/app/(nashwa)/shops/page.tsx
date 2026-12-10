import PageShell, { EmptyState } from "@/components/PageShell";
import pool from "@/database/pool";
import { authMe } from "@/app/(authentication)/lib/authMe";
import FollowShopButton from "@/components/FollowShopButton";
import { Search } from "@mynaui/icons-react";
import Image from "next/image";
import Link from "next/link";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Shops - Nashwa",
  description: "Browse student entrepreneur shops on Nashwa.",
};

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

    const params: any[] = [currentUid];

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
      title="Campus shops"
      text="Shops run by students. Follow the ones you like to see their new products first."
      action={
        <form className="w-full sm:w-72" action="/shops" method="get">
          <label className="flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-2 focus-within:border-brand">
            <Search size={16} className="text-muted shrink-0" />
            <input
              name="q"
              defaultValue={q}
              aria-label="Search shops"
              placeholder="Shop, owner or university"
              className="w-full bg-transparent outline-none text-sm"
            />
          </label>
        </form>
      }
    >
      {followedShops.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-bold">Shops you follow</h2>
          <ShopGrid shops={followedShops} canFollow={canFollow} />
        </section>
      )}

      {suggestedShops.length > 0 && (
        <section className="flex flex-col gap-3">
          {followedShops.length > 0 && <h2 className="text-lg font-bold">More shops</h2>}
          <ShopGrid shops={suggestedShops} canFollow={canFollow} />
        </section>
      )}

      {shops.length === 0 && (
        <EmptyState
          title={q ? `No shop matches “${q}”` : "No shops yet"}
          text={q ? "Check the spelling or try a shorter word." : "New shops appear here after an admin approves them."}
        >
          {q && <Link href="/shops" className="text-sm font-semibold text-brand hover:underline">See all shops</Link>}
        </EmptyState>
      )}
    </PageShell>
  );
}

function ShopGrid({ shops, canFollow }: { shops: ShopRow[]; canFollow: boolean }) {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
      {shops.map((shop) => (
        <article key={shop.shop_uid} className="card flex gap-3 p-3.5 min-w-0">
          <Link href={`/shop/${shop.shop_uid}`} tabIndex={-1} aria-hidden="true" className="relative h-18 w-18 shrink-0 overflow-hidden rounded-lg bg-brand/10 text-brand flex items-center justify-center font-bold text-3xl">
            {shop.profile_photo_url ? (
              <Image src={shop.profile_photo_url} alt="" fill sizes="72px" className="object-cover" />
            ) : (
              shop.shop_name[0]?.toUpperCase()
            )}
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
              {shop.product_count} {shop.product_count === 1 ? "product" : "products"}, {shop.follower_count}{" "}
              {shop.follower_count === 1 ? "follower" : "followers"}
            </p>
          </div>
        </article>
      ))}
    </div>
  );
}
