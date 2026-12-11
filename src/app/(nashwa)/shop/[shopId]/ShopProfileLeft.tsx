"use client";

import Photo from "@/components/Photo";
import { Mail, Pin, Building, Star } from "@mynaui/icons-react";
import ContactSellerWidget from "@/components/ContactSellerWidget";
import FollowShopButton from "@/components/FollowShopButton";
import { useLang, useT } from "@/i18n/client";
import { backOnText } from "@/lib/shopControls";

interface ShopProfileLeftProps {
  shop: {
    shop_uid: string;
    owner_uid: string;
    shop_name: string;
    shop_email: string;
    shop_phone: string;
    shop_location: string;
    shop_description: string;
    shop_bio: string | null;
    cover_photo_url: string | null;
    profile_photo_url: string | null;
    instagram_url: string | null;
    facebook_url: string | null;
    avg_rating: string | number | null;
    university_name: string | null;
    owner_username: string;
    followers_count: number;
    rating_count: number;
    posts_count: number;
    items_sold_count: number;
    is_following: boolean;
    paused_now?: boolean;
    pause_note?: string | null;
    paused_until?: string | null;
  };
  currentUser: { uid: string; username: string } | null;
  canFollow: boolean;
}

export default function ShopProfileLeft({
  shop,
  currentUser,
  canFollow,
}: ShopProfileLeftProps) {
  const t = useT();
  const lang = useLang();
  return (
    <div className="flex flex-col border border-line bg-white rounded-2xl overflow-hidden">
      {/* Cover Photo Container */}
      <div className="relative h-36 md:h-40 w-full bg-gray-100">
        <Photo src={shop.cover_photo_url} alt={t.shop.cover} fill className="object-cover" priority fallback={<div className="cover-plain w-full h-full" />} />

        {/* Profile Photo Overlapping bottom-left */}
        <div className="absolute -bottom-8 left-4 h-20 w-20 rounded-full border-4 border-white bg-white overflow-hidden shrink-0 z-10 shadow-xs">
          <Photo src={shop.profile_photo_url} alt={shop.shop_name} fill className="object-cover" fallback={<div className="w-full h-full bg-[#fdf0ef] flex items-center justify-center text-2xl font-bold text-brand">
              {shop.shop_name[0]?.toUpperCase()}
            </div>} />
        </div>
      </div>

      {/* Row Beside Profile Photo */}
      <div className="pl-28 pr-4 pt-3 pb-4 flex flex-wrap justify-between items-start gap-3 sm:gap-4">
        <div className="min-w-0">
          <h1 className="text-xl font-bold leading-tight wrap-break-word">
            {shop.shop_name}
          </h1>
          <p className="text-2xs text-muted truncate leading-normal mt-0.5">
            {t.shop.runBy(shop.owner_username)}
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 shrink-0">
          <ContactSellerWidget
            shopUid={shop.shop_uid}
            shopName={shop.shop_name}
            shopOwnerUid={shop.owner_uid}
            shopAvatar={shop.profile_photo_url}
            currentUser={currentUser}
            iconOnly={true}
          />
          <FollowShopButton
            shopUid={shop.shop_uid}
            initialIsFollowing={shop.is_following}
            canFollow={canFollow}
            variant="solid"
            className="h-9 rounded-lg shadow-sm"
          />
        </div>
      </div>

      {shop.paused_now && (
        <div className="mx-4 mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">
          <p className="font-semibold">
            {shop.paused_until ? t.controls.buyerBackOn(backOnText(shop.paused_until, lang)) : t.controls.buyerOnBreak}
          </p>
          {shop.pause_note && <p className="mt-0.5 wrap-break-word">{shop.pause_note}</p>}
        </div>
      )}

      {/* Bio Section (skip if empty) */}
      {shop.shop_bio && shop.shop_bio.trim() !== "" && (
        <div className="px-5 py-4 border-t border-line flex flex-col gap-1.5">
          <h2 className="text-base font-bold">{t.shop.about}</h2>
          <p className="text-xs text-[#4f4f4f] leading-relaxed font-normal whitespace-pre-wrap">
            {shop.shop_bio}
          </p>
        </div>
      )}

      {/* About Section */}
      <div className="px-5 py-4 border-t border-line flex flex-col gap-3.5">
        <h2 className="text-base font-bold">{t.shop.contact}</h2>
        <div className="flex flex-col gap-3 text-xs text-[#4f4f4f]">
          <div className="flex items-center gap-3">
            <Mail size={15} className="text-brand shrink-0" />
            <span className="truncate leading-tight select-all">{shop.shop_email}</span>
          </div>
          <div className="flex items-center gap-3">
            <svg
              viewBox="0 0 24 24"
              width="15"
              height="15"
              stroke="#b3504a"
              strokeWidth="2"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="shrink-0"
            >
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
            </svg>
            <span className="leading-tight">{shop.shop_phone}</span>
          </div>
          {shop.university_name && (
            <div className="flex items-center gap-3">
              <Building size={15} className="text-brand shrink-0" />
              <span className="leading-tight">{shop.university_name}</span>
            </div>
          )}
          {shop.instagram_url && (
            <div className="flex items-center gap-3">
              <svg
                viewBox="0 0 24 24"
                width="15"
                height="15"
                stroke="#b3504a"
                strokeWidth="2"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="shrink-0"
              >
                <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
              </svg>
              <a
                href={shop.instagram_url}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline truncate text-gray-600 font-medium"
              >
                {shortLink(shop.instagram_url)}
              </a>
            </div>
          )}
          {shop.facebook_url && (
            <div className="flex items-center gap-3">
              <svg
                viewBox="0 0 24 24"
                width="15"
                height="15"
                stroke="#b3504a"
                strokeWidth="2"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="shrink-0"
              >
                <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
              </svg>
              <a
                href={shop.facebook_url}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline truncate text-gray-600 font-medium"
              >
                {shortLink(shop.facebook_url)}
              </a>
            </div>
          )}
          <div className="flex items-center gap-3">
            <Pin size={15} className="text-brand shrink-0" />
            <span className="leading-tight">{shop.shop_location}</span>
          </div>
        </div>
      </div>

      {/* Metrics Section */}
      <div className="px-2 py-3 border-t border-line flex justify-between items-center text-center">
        <div className="flex flex-col items-center flex-1 border-r border-line">
          <span className="text-lg leading-tight font-bold">{shop.followers_count}</span>
          <span className="text-2xs text-muted">
            {t.shop.followers}
          </span>
        </div>
        <div className="flex flex-col items-center flex-1 border-r border-line">
          <span className="text-lg leading-tight font-bold flex items-center justify-center gap-0.5">
            {Number(shop.avg_rating) ? Number(shop.avg_rating).toFixed(1) : "—"}
            <Star
              size={11}
              fill={shop.avg_rating ? "#b3504a" : "none"}
              className="text-brand shrink-0"
            />
          </span>
          <span className="text-2xs text-muted">
            {t.shop.rating(shop.rating_count)}
          </span>
        </div>
        <div className="flex flex-col items-center flex-1 border-r border-line">
          <span className="text-lg leading-tight font-bold">{shop.posts_count}</span>
          <span className="text-2xs text-muted">
            {t.shop.products}
          </span>
        </div>
        <div className="flex flex-col items-center flex-1">
          <span className="text-lg leading-tight font-bold">{shop.items_sold_count}</span>
          <span className="text-2xs text-muted">
            {t.shop.sold}
          </span>
        </div>
      </div>
    </div>
  );
}

// "https://www.instagram.com/myshop/" reads better as "instagram.com/myshop"
function shortLink(url: string) {
  return url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
}
