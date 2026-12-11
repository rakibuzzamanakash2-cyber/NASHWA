"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Photo from "@/components/Photo";
import ProductTile, { PRODUCT_GRID } from "@/components/ProductTile";
import Link from "next/link";
import { useToastStore } from "@/zustand/toastStore";
import { useLang, useT } from "@/i18n/client";
import { dateLocale } from "@/i18n/types";
import Lightbox from "@/components/Lightbox";

interface ShopResult {
  shop_uid: string;
  shop_name: string;
  shop_location: string;
  profile_photo_url: string | null;
  avg_rating: string | null;
  follower_count: number;
  university_name: string | null;
}

interface ProductResult {
  product_uid: string;
  title: string;
  description: string | null;
  price: string;
  currency: string;
  category: string | null;
  image_url: string | null;
  shop_uid: string;
  shop_name: string;
  shop_profile_photo_url: string | null;
}

interface EventResult {
  event_uid: string;
  title: string;
  description: string | null;
  image_url: string | null;
  venue: string;
  start_at: string;
  ends_at: string;
  shop_uid?: string;
}

interface CommunityResult {
  university_uid: string;
  university_name: string;
  description: string | null;
  logo_url: string | null;
}

interface SearchData {
  shops: ShopResult[];
  products: ProductResult[];
  events: EventResult[];
  communities: CommunityResult[];
}

export default function SearchResultsClient() {
  const searchParams = useSearchParams();
  const query = searchParams.get("q") || "";
  const addToast = useToastStore((s) => s.addToast);
  const t = useT();
  const lang = useLang();

  const [activeTab, setActiveTab] = useState<"all" | "shops" | "products" | "events" | "communities">("all");
  // The search the shown results belong to. While it differs from the
  // current one, the new results are still loading.
  const [loadedQuery, setLoadedQuery] = useState<string | null>(null);
  const loading = Boolean(query) && loadedQuery !== query;
  const [data, setData] = useState<SearchData>({ shops: [], products: [], events: [], communities: [] });
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);

  useEffect(() => {
    if (!query) return;

    fetch(`/api/search?q=${encodeURIComponent(query)}`)
      .then((res) => res.json())
      .then((d) => {
        setData({
          shops: d.shops || [],
          products: d.products || [],
          events: d.events || [],
          communities: d.communities || [],
        });
      })
      .catch(() => {
        addToast(t.results.failed, "error");
      })
      .finally(() => {
        setLoadedQuery(query);
      });
  }, [query, addToast, t]);

  if (!query) {
    return (
      <div className="bg-white rounded-2xl border border-line p-12 text-center">
        <p className="text-sm font-semibold text-[#1a1a1a]">{t.results.title}</p>
        <p className="text-xs text-muted mt-1">{t.results.text}</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex flex-col gap-4 animate-pulse">
        <div className="h-10 bg-gray-200 rounded-xl w-64" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-white border border-line rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  const totalResults =
    data.shops.length + data.products.length + data.events.length + data.communities.length;

  return (
    <div className="flex flex-col gap-6">
      {/* Search Header */}
      <div>
        <h1 className="text-2xl md:text-3xl font-bold leading-tight wrap-break-word">
          {t.results.for(query)}
        </h1>
        <p className="text-xs text-muted mt-1">{t.results.count(totalResults)}</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-line pb-1 overflow-x-auto">
        {(["all", "shops", "products", "events", "communities"] as const).map((tab) => {
          const count =
            tab === "all"
              ? totalResults
              : tab === "shops"
              ? data.shops.length
              : tab === "products"
              ? data.products.length
              : tab === "events"
              ? data.events.length
              : data.communities.length;

          return (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-2 text-xs font-semibold border-b-2 transition-all capitalize shrink-0 cursor-pointer ${
                activeTab === tab
                  ? "border-brand text-brand"
                  : "border-transparent text-muted hover:text-[#555]"
              }`}
            >
              {{ all: t.results.all, shops: t.results.shops, products: t.results.products, events: t.results.events, communities: t.results.universities }[tab]} ({count})
            </button>
          );
        })}
      </div>

      {/* Results Container */}
      {totalResults === 0 ? (
        <div className="bg-white rounded-2xl border border-line p-12 text-center">
          <p className="text-sm font-semibold text-[#1a1a1a]">{t.results.none}</p>
          <p className="text-xs text-muted mt-1">{t.results.noneText}</p>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {/* 1. SHOPS */}
          {(activeTab === "all" || activeTab === "shops") && data.shops.length > 0 && (
            <div className="flex flex-col gap-3">
              <h2 className="text-lg font-bold">{t.results.shops}</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {data.shops.map((shop) => (
                  <div key={shop.shop_uid} className="bg-white border border-line p-4 rounded-2xl flex items-center gap-3 hover:border-brand/30 transition-all">
                    <div
                      onClick={() => shop.profile_photo_url && setLightboxSrc(shop.profile_photo_url)}
                      className="relative w-12 h-12 rounded-xl overflow-hidden border border-line bg-[#fafafa] shrink-0 cursor-pointer"
                    >
                      <Photo src={shop.profile_photo_url} alt={shop.shop_name} fill className="object-cover" fallback={<div className="w-full h-full flex items-center justify-center font-bold text-brand text-sm">
                          {shop.shop_name.charAt(0).toUpperCase()}
                        </div>} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <Link href={`/shop/${shop.shop_uid}`} className="text-sm font-bold text-[#1a1a1a] hover:text-brand transition-colors truncate block">
                        {shop.shop_name}
                      </Link>
                      <span className="text-2xs text-muted truncate block mt-0.5">
                        {shop.university_name || shop.shop_location}
                      </span>
                      <div className="flex items-center gap-3 mt-1.5 text-2xs text-[#555] font-normal">
                        <span className="flex items-center gap-0.5">
                          <svg width="10" height="10" viewBox="0 0 24 24" fill="#b3504a" stroke="#b3504a" strokeWidth="1">
                            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                          </svg>
                          {Number(shop.avg_rating) ? Number(shop.avg_rating).toFixed(1) : t.search.newShop}
                        </span>
                        <span>{t.lists.followers(shop.follower_count)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 2. PRODUCTS */}
          {(activeTab === "all" || activeTab === "products") && data.products.length > 0 && (
            <div className="flex flex-col gap-3">
              <h2 className="text-lg font-bold">{t.results.products}</h2>
              <div className={PRODUCT_GRID}>
                {data.products.map((product) => (
                  <ProductTile key={product.product_uid} product={product} />
                ))}
              </div>
            </div>
          )}

          {/* 3. EVENTS */}
          {(activeTab === "all" || activeTab === "events") && data.events.length > 0 && (
            <div className="flex flex-col gap-3">
              <h2 className="text-lg font-bold">{t.results.events}</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {data.events.map((event) => (
                  <div key={event.event_uid} className="bg-white border border-line p-4 rounded-2xl flex gap-3 hover:border-brand/30 transition-all">
                    <div
                      onClick={() => event.image_url && setLightboxSrc(event.image_url)}
                      className="relative w-16 h-16 rounded-xl overflow-hidden bg-[#fafafa] border border-line shrink-0 cursor-pointer"
                    >
                      <Photo src={event.image_url} alt={event.title} fill className="object-cover" fallback={<div className="w-full h-full flex items-center justify-center text-gray-300">
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                          </svg>
                        </div>} />
                    </div>
                    <div className="min-w-0 flex-1 flex flex-col justify-between">
                      <div>
                        <Link href={`/feasts-events/${event.event_uid}`} className="block text-xs font-bold text-[#1a1a1a] line-clamp-1 hover:text-brand">{event.title}</Link>
                        <p className="text-2xs text-muted leading-none mt-0.5">{event.venue}</p>
                        {event.description && (
                          <p className="text-2xs text-muted mt-1 line-clamp-2 leading-relaxed">{event.description}</p>
                        )}
                      </div>
                      <div className="mt-1 text-2xs text-brand font-semibold">
                        {t.results.ends(new Date(event.ends_at).toLocaleDateString(dateLocale(lang)))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. COMMUNITIES */}
          {(activeTab === "all" || activeTab === "communities") && data.communities.length > 0 && (
            <div className="flex flex-col gap-3">
              <h2 className="text-lg font-bold">{t.results.universities}</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {data.communities.map((c) => (
                  <div key={c.university_uid} className="bg-white border border-line p-4 rounded-2xl flex items-center gap-3 hover:border-brand/30 transition-all">
                    <div
                      onClick={() => c.logo_url && setLightboxSrc(c.logo_url)}
                      className="relative w-12 h-12 rounded-xl overflow-hidden border border-line bg-[#fafafa] shrink-0 cursor-pointer"
                    >
                      <Photo src={c.logo_url} alt={c.university_name} fill className="object-cover" fallback={<div className="w-full h-full flex items-center justify-center font-bold text-brand text-sm bg-[#fdf0ef]">
                          {c.university_name.charAt(0).toUpperCase()}
                        </div>} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <Link href={`/university/${c.university_uid}`} className="text-sm font-bold text-[#1a1a1a] hover:text-brand transition-colors truncate block">
                        {c.university_name}
                      </Link>
                      {c.description && (
                        <p className="text-2xs text-muted mt-0.5 line-clamp-2 leading-relaxed">{c.description}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Lightbox */}
      {lightboxSrc && (
        <Lightbox
          src={lightboxSrc}
          alt={t.results.preview}
          onClose={() => setLightboxSrc(null)}
        />
      )}
    </div>
  );
}
