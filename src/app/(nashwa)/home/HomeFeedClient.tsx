"use client";

import { useState } from "react";
import FilterBar, { FilterState } from "./FilterBar";
import { EmptyState } from "@/components/PageShell";
import ProductCard from "./ProductCard";
import SiteFooter from "@/components/SiteFooter";
import Link from "next/link";
import { useT } from "@/i18n/client";

export type FeedProduct = {
  product_uid: string;
  title: string;
  description: string | null;
  price: string;
  original_price: string | null;
  discount_percent: string | null;
  currency: string;
  category: string | null;
  product_type: string;
  stock_count?: number | null;
  inside_delivery_charge: string;
  outside_delivery_charge: string;
  free_on_campus_delivery: boolean;
  image_url: string | null;
  image_urls: string[];
  comment_count: number;
  sold_count: number;
  like_count: number;
  avg_rating: string | null;
  shop_uid: string;
  shop_name: string;
  shop_location: string;
  shop_profile_photo_url: string | null;
  shop_university_name: string | null;
  shop_blocked: boolean;
  event_status: string | null;
  shop_owner_uid?: string;
};

interface Props {
  initialProducts: FeedProduct[];
  communities: { university_uid: string; university_name: string; logo_url?: string | null }[];
  currentUserId: string | null;
  currentUserRole: string | null;
  initialFollowedShops: string[];
  initialSavedProducts: string[];
  initialReactedProducts: string[];
  intro?: React.ReactNode;
  /** The visitor's campus. The feed starts on its tab; initialProducts are from it. */
  campus?: { university_uid: string; label: string; name: string } | null;
}

export default function HomeFeedClient({
  initialProducts,
  communities,
  currentUserId,
  currentUserRole,
  initialFollowedShops,
  initialSavedProducts,
  initialReactedProducts,
  intro,
  campus = null,
}: Props) {
  const t = useT();
  const [products, setProducts] = useState<FeedProduct[]>(initialProducts);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(initialProducts.length === 20);
  const [page, setPage] = useState(1);
  const [activeFilters, setActiveFilters] = useState<FilterState | null>(null);
  const [followedShops, setFollowedShops] = useState<Set<string>>(new Set(initialFollowedShops));
  const [savedProducts, setSavedProducts] = useState<Set<string>>(new Set(initialSavedProducts));
  const [reactedProducts, setReactedProducts] = useState<Set<string>>(new Set(initialReactedProducts));

  const loadPage = async (filters: FilterState | null, nextPage: number) => {
    const params = new URLSearchParams({ page: String(nextPage) });
    if (filters) {
      params.set("tab", filters.tab);
      // The campus tab is the feed of one place, whatever the place filter says
      if (filters.tab === "campus" && campus) params.set("communityId", campus.university_uid);
      params.set("minPrice", String(filters.minPrice));
      // The slider ends at 10000, which means "no limit"
      if (filters.maxPrice < 10000) params.set("maxPrice", String(filters.maxPrice));
      if (filters.category.length > 0) params.set("category", filters.category.join(","));
      if (filters.tab !== "campus" && filters.communityId.length > 0) params.set("communityId", filters.communityId.join(","));
    } else if (campus) {
      params.set("tab", "campus");
      params.set("communityId", campus.university_uid);
    }
    const res = await fetch(`/api/feed?${params}`);
    if (!res.ok) throw new Error("Feed request failed");
    return (await res.json()) as { products: FeedProduct[]; hasMore: boolean };
  };

  const fetchFeed = async (filters: FilterState) => {
    setActiveFilters(filters);
    setLoading(true);
    try {
      const data = await loadPage(filters, 1);
      setProducts(data.products || []);
      setHasMore(data.hasMore);
      setPage(1);
    } catch (e) {
      console.error("Feed fetch error:", e);
    } finally {
      setLoading(false);
    }
  };

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const data = await loadPage(activeFilters, page + 1);
      setProducts((prev) => {
        const shown = new Set(prev.map((p) => p.product_uid));
        return [...prev, ...data.products.filter((p) => !shown.has(p.product_uid))];
      });
      setHasMore(data.hasMore);
      setPage(page + 1);
    } catch (e) {
      console.error("Feed fetch error:", e);
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* The welcome scrolls away with the feed; the filters stay at the top */}
      <div className="flex-1 overflow-y-auto min-h-0 custom-scrollbar">
        {intro && <div className="mb-2.5">{intro}</div>}
        <div className="sticky top-0 z-20 bg-page pb-2.5">
          <FilterBar onFilterChange={fetchFeed} communities={communities} campusLabel={campus?.label} />
        </div>
        {loading ? (
          <div className="flex flex-col gap-2.5">
            {[1, 2, 3].map(i => (
              <div key={i} className="card p-3.5">
                <div className="flex items-center gap-2.5 mb-3">
                  <div className="skeleton w-11 h-11 rounded-lg" />
                  <div className="flex-1 flex flex-col gap-1.5">
                    <div className="skeleton h-3 w-2/5" />
                    <div className="skeleton h-2.5 w-1/3" />
                  </div>
                </div>
                <div className="skeleton h-2.5 w-4/5 mb-1.5" />
                <div className="skeleton h-2.5 w-3/5 mb-3" />
                <div className="flex gap-2.5">
                  <div className="skeleton w-40 h-35" />
                  <div className="skeleton flex-1 h-35" />
                </div>
              </div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <FeedEmpty filters={activeFilters} campus={campus} />
        ) : (
          <div className="flex flex-col gap-2.5">
            {products.map(product => (
              <ProductCard
                key={product.product_uid}
                product={product}
                currentUserId={currentUserId}
                currentUserRole={currentUserRole}
                isFollowing={followedShops.has(product.shop_uid)}
                isSaved={savedProducts.has(product.product_uid)}
                hasReacted={reactedProducts.has(product.product_uid)}
                onFollowChange={(shopUid, following) => {
                  setFollowedShops(prev => {
                    const next = new Set(prev);
                    if (following) next.add(shopUid); else next.delete(shopUid);
                    return next;
                  });
                }}
                onSaveChange={(prodUid, saved) => {
                  setSavedProducts(prev => {
                    const next = new Set(prev);
                    if (saved) next.add(prodUid); else next.delete(prodUid);
                    return next;
                  });
                }}
                onReactChange={(prodUid, reacted) => {
                  setReactedProducts(prev => {
                    const next = new Set(prev);
                    if (reacted) next.add(prodUid); else next.delete(prodUid);
                    return next;
                  });
                }}
              />
            ))}
            {hasMore && (
              <button
                type="button"
                onClick={loadMore}
                disabled={loadingMore}
                className="bg-white border border-line rounded-xl py-3 text-xs font-bold text-brand hover:border-brand disabled:opacity-50 cursor-pointer"
              >
                {loadingMore ? t.common.loading : t.feed.showMore}
              </button>
            )}
          </div>
        )}
        <SiteFooter />
      </div>
    </div>
  );
}
// What to say when the feed has nothing, with a next step where there is one
function FeedEmpty({
  filters,
  campus,
}: {
  filters: FilterState | null;
  campus: { name: string } | null;
}) {
  const t = useT();
  const tab = filters?.tab ?? (campus ? "campus" : "explore");
  const filtered = Boolean(
    filters && (filters.category.length > 0 || filters.minPrice > 0 || filters.maxPrice < 10000 ||
      (tab !== "campus" && filters.communityId.length > 0)),
  );
  const openShop = (
    <Link href="/shop/create-shop" className="px-4 py-2 rounded-lg bg-brand text-white text-sm font-semibold hover:bg-brand-dark">
      {t.feed.openShop}
    </Link>
  );

  if (tab === "following") {
    return <EmptyState title={t.feed.emptyFollowingTitle} text={t.feed.emptyFollowingText} />;
  }
  if (filtered) {
    return <EmptyState title={t.feed.emptyTitle} text={t.feed.emptyText} />;
  }
  if (tab === "campus" && campus) {
    return (
      <EmptyState title={t.feed.emptyCampusTitle(campus.name)} text={t.feed.emptyCampusText}>
        {openShop}
        <Link href="/university" className="px-4 py-2 rounded-lg border border-line text-sm font-semibold hover:border-brand hover:text-brand">
          {t.feed.otherCampuses}
        </Link>
      </EmptyState>
    );
  }
  if (tab === "preorder") {
    return <EmptyState title={t.feed.emptyPreorderTitle} text={t.feed.emptyPreorderText} />;
  }
  return (
    <EmptyState title={t.feed.emptyStartTitle} text={t.feed.emptyStartText}>
      {openShop}
    </EmptyState>
  );
}
