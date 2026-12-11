"use client";

import { useState } from "react";
import Link from "next/link";
import { EmptyState } from "@/components/PageShell";
import ProductCard from "../home/ProductCard";
import type { FeedProduct } from "../home/HomeFeedClient";
import { useT } from "@/i18n/client";

interface Props {
  initialProducts: FeedProduct[];
  currentUserId: string;
  initialFollowedShops: string[];
  initialReactedProducts: string[];
}

export default function SavedPostsClient({
  initialProducts,
  currentUserId,
  initialFollowedShops,
  initialReactedProducts,
}: Props) {
  const t = useT();
  const [products] = useState<FeedProduct[]>(initialProducts);
  const [followedShops, setFollowedShops] = useState<Set<string>>(new Set(initialFollowedShops));
  const [reactedProducts, setReactedProducts] = useState<Set<string>>(new Set(initialReactedProducts));
  const [savedProducts, setSavedProducts] = useState<Set<string>>(
    new Set(initialProducts.map((p) => p.product_uid))
  );

  return (
    <div className="flex flex-col gap-4 w-full">
      {products.length === 0 ? (
        <EmptyState title={t.lists.nothingSaved} text={t.lists.nothingSavedText}>
          <Link href="/" className="px-4 py-2 rounded-lg bg-brand text-white text-sm font-semibold hover:bg-brand-dark">
            {t.lists.findProducts}
          </Link>
        </EmptyState>
      ) : (
        products.map((product) => {
          const isSaved = savedProducts.has(product.product_uid);
          if (!isSaved) return null;

          return (
            <ProductCard
              key={product.product_uid}
              product={product}
              currentUserId={currentUserId}
              currentUserRole="customer"
              isFollowing={followedShops.has(product.shop_uid)}
              isSaved={true}
              hasReacted={reactedProducts.has(product.product_uid)}
              onFollowChange={(shopUid, following) => {
                setFollowedShops((prev) => {
                  const next = new Set(prev);
                  if (following) next.add(shopUid);
                  else next.delete(shopUid);
                  return next;
                });
              }}
              onSaveChange={(prodUid, saved) => {
                setSavedProducts((prev) => {
                  const next = new Set(prev);
                  if (saved) next.add(prodUid);
                  else next.delete(prodUid);
                  return next;
                });
              }}
              onReactChange={(prodUid, reacted) => {
                setReactedProducts((prev) => {
                  const next = new Set(prev);
                  if (reacted) next.add(prodUid);
                  else next.delete(prodUid);
                  return next;
                });
              }}
            />
          );
        })
      )}
    </div>
  );
}
