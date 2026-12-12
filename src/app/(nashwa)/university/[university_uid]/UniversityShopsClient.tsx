"use client";

import { useState } from "react";
import Photo from "@/components/Photo";
import ProductPhoto from "@/components/ProductPhoto";
import SiteFooter from "@/components/SiteFooter";
import Link from "next/link";
import { Building, ArrowLeft } from "@mynaui/icons-react";
import FollowShopButton from "@/components/FollowShopButton";
import { EmptyState } from "@/components/PageShell";
import Lightbox from "@/components/Lightbox";
import { useT } from "@/i18n/client";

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

interface UniversityShopsClientProps {
  university: {
    university_uid: string;
    university_name: string;
    description: string | null;
    logo_url: string | null;
  };
  shops: ShopRow[];
  shopImages: Record<string, string[]>;
  currentUid: string | null;
  /** Member count line, join button and section tabs, drawn by the server */
  community?: React.ReactNode;
  tabs?: React.ReactNode;
  /** Another section's content in place of the shop list */
  children?: React.ReactNode;
}

export default function UniversityShopsClient({
  university,
  shops,
  shopImages,
  currentUid,
  community,
  tabs,
  children,
}: UniversityShopsClientProps) {
  const t = useT();
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);

  return (
    <div className="mx-auto w-full max-w-6xl px-2 py-3 md:px-4 md:py-5 flex flex-col gap-5">
      <header className="flex flex-col gap-3">
        <Link href="/university" className="inline-flex w-fit items-center gap-1.5 text-sm text-muted hover:text-brand">
          <ArrowLeft size={16} />
          {t.lists.allUniversities}
        </Link>
        <div className="flex items-center gap-4">
          <button
            type="button"
            aria-label={t.lists.viewLogo}
            disabled={!university.logo_url}
            onClick={() => setLightboxSrc(university.logo_url)}
            className="relative h-18 w-18 shrink-0 overflow-hidden bg-brand/10 text-brand flex items-center justify-center enabled:cursor-pointer"
          >
            <Photo src={university.logo_url} alt="" fill sizes="72px" className="object-cover" fallback={<Building size={30} stroke={1.5} />} />
          </button>
          <div className="min-w-0">
            <h1 className="text-2xl md:text-3xl font-bold leading-tight text-balance">{university.university_name}</h1>
            <p className="text-sm text-muted">{t.lists.shopCount(shops.length)}</p>
          </div>
        </div>
        {university.description && <p className="text-sm max-w-prose">{university.description}</p>}
        {community}
      </header>

      {tabs}

      {children ?? (shops.length === 0 ? (
        <EmptyState title={t.lists.noShopsHere} text={t.lists.noShopsHereText} />
      ) : (
        <section className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {shops.map((shop) => {
            const images = shopImages[shop.shop_uid] || [];
            return (
              <article key={shop.shop_uid} className="card p-3.5 flex flex-col gap-3">
                <div className="flex items-start gap-3">
                  <Link href={`/shop/${shop.shop_uid}`} tabIndex={-1} aria-hidden="true" className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-brand/10 text-brand flex items-center justify-center font-bold text-2xl">
                    <Photo src={shop.profile_photo_url} alt="" fill sizes="56px" className="object-cover" fallback={shop.shop_name[0]?.toUpperCase()} />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link href={`/shop/${shop.shop_uid}`} className="block truncate text-base font-bold leading-tight hover:text-brand">
                      {shop.shop_name}
                    </Link>
                    <p className="truncate text-xs text-muted">{shop.shop_location}</p>
                    <p className="text-xs text-muted">{t.lists.followers(shop.followers_count)}</p>
                  </div>
                  <FollowShopButton shopUid={shop.shop_uid} initialIsFollowing={shop.is_following} canFollow={Boolean(currentUid)} className="shrink-0" />
                </div>
                <p className="line-clamp-2 text-xs">{shop.shop_description}</p>
                {images.length > 0 && (
                  <div className="mt-auto grid grid-cols-4 gap-2">
                    {images.map((image, index) => (
                      <button
                        key={image}
                        type="button"
                        aria-label={t.lists.viewPhoto(index + 1)}
                        onClick={() => setLightboxSrc(image)}
                        className="relative aspect-square overflow-hidden bg-[#eeecea] cursor-pointer"
                      >
                        <ProductPhoto src={image} alt={t.product.photo(index + 1)} sizes="96px" iconSize={18} />
                      </button>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </section>
      ))}

      {lightboxSrc && <Lightbox src={lightboxSrc} onClose={() => setLightboxSrc(null)} alt="Photo" />}
      <SiteFooter />
    </div>
  );
}
