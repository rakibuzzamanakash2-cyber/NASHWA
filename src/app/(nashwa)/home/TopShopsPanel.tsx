"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Star } from "@mynaui/icons-react";

interface Shop {
  shop_uid: string;
  shop_name: string;
  shop_location: string;
  profile_photo_url: string | null;
  avg_rating: string | null;
  follower_count: number;
  university_name: string | null;
  owner_name: string;
}

export default function TopShopsPanel({
  shops,
  userId,
  followedShops,
}: {
  shops: Shop[];
  userId: string | null;
  followedShops: string[];
}) {
  const [activeTab, setActiveTab] = useState<"top" | "following">("top");

  const displayedShops =
    activeTab === "top"
      ? shops
      : shops.filter((shop) => followedShops.includes(shop.shop_uid));

  return (
    <div className="card flex flex-col min-h-0 max-h-full overflow-hidden">
      <div className="px-2 py-1.5 border-b border-line flex items-center gap-1 text-sm leading-none">
        <button
          onClick={() => setActiveTab("top")}
          className={`px-3 py-2 cursor-pointer transition-colors font-semibold ${
            activeTab === "top" ? "bg-brand/10 text-brand" : "text-muted hover:text-brand"
          }`}
        >
          Top shops
        </button>
        <button
          onClick={() => setActiveTab("following")}
          className={`px-3 py-2 cursor-pointer transition-colors font-semibold ${
            activeTab === "following" ? "bg-brand/10 text-brand" : "text-muted hover:text-brand"
          }`}
        >
          Following <span className="font-normal">{followedShops.length}</span>
        </button>
      </div>

      {/* Shops List */}
      <div className="flex flex-col overflow-y-auto custom-scrollbar divide-y divide-line">
        {displayedShops.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 px-4 text-center">
            <p className="text-xs text-muted">
              {activeTab === "following"
                ? "You don't follow any shops yet."
                : "No shops yet."}
            </p>
            {activeTab === "following" && (
              <button
                onClick={() => setActiveTab("top")}
                className="text-xs text-brand hover:underline font-bold mt-2 cursor-pointer"
              >
                See top shops
              </button>
            )}
          </div>
        ) : (
          displayedShops.map((shop) => (
            <Link
              key={shop.shop_uid}
              href={`/shop/${shop.shop_uid}`}
              className="group flex gap-3 px-3.5 py-3 hover:bg-brand/5 transition-colors"
            >
              <div className="relative w-14 h-14 shrink-0 rounded-lg overflow-hidden bg-brand/10 text-brand text-2xl font-bold flex items-center justify-center">
                {shop.profile_photo_url ? (
                  <Image src={shop.profile_photo_url} alt="" fill sizes="56px" className="object-cover" />
                ) : (
                  shop.shop_name[0]?.toUpperCase()
                )}
              </div>
              <div className="min-w-0 text-xs text-muted">
                <p className="text-base font-semibold leading-tight text-[#1a1a1a] truncate group-hover:text-brand">{shop.shop_name}</p>
                <p className="truncate">{shop.university_name || shop.shop_location}</p>
                <p className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1">
                    <Star size={13} className="text-brand" fill={shop.avg_rating ? "#b3504a" : "none"} />
                    {Number(shop.avg_rating) ? Number(shop.avg_rating).toFixed(1) : "No reviews"}
                  </span>
                  <span>{shop.follower_count} {shop.follower_count === 1 ? "follower" : "followers"}</span>
                </p>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
