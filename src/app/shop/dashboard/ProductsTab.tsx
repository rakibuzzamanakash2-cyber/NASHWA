"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { EditOne, Package, PlusCircle, Search, Trash } from "@mynaui/icons-react";
import ProductCommentThread from "@/app/(nashwa)/home/ProductCommentThread";
import { EmptyState } from "@/components/PageShell";
import { btnPlain, btnPrimary } from "@/lib/buttons";
import { taka } from "@/lib/taka";
import { TabHeader } from "./DashboardMenu";

interface ShopProduct {
  product_uid: string;
  title: string;
  price: string;
  image_url: string | null;
  reaction_count?: number;
  comment_count?: number;
  original_price?: string | number | null;
  discount_percent?: string | number | null;
  category?: string | null;
  product_type?: string;
  status?: string;
}

interface ProductsTabProps<T extends ShopProduct> {
  products: T[];
  shopUid: string;
  userUid: string;
  onAdd: () => void;
  onEdit: (product: T) => void;
  onDelete: (productUid: string) => void;
}

function label(product: ShopProduct) {
  if (product.status === "event_pending") return "Waiting for event approval";
  if (product.product_type === "preorder") return "Pre-order";
  if (product.product_type === "event") return "Event product";
  return null;
}

const ICON_BUTTON = "flex h-10 w-10 shrink-0 items-center justify-center cursor-pointer text-muted transition-colors";

export default function ProductsTab<T extends ShopProduct>({ products, shopUid, userUid, onAdd, onEdit, onDelete }: ProductsTabProps<T>) {
  const [search, setSearch] = useState("");
  const [openComments, setOpenComments] = useState<string | null>(null);
  const [shown, setShown] = useState(20);
  const matching = products.filter((product) => product.title.toLowerCase().includes(search.trim().toLowerCase()));

  return (
    <>
      <TabHeader title="Products" text={`${products.length} ${products.length === 1 ? "product" : "products"} in your shop`}>
        <button type="button" onClick={onAdd} className={btnPrimary}>
          <PlusCircle size={18} /> Add product
        </button>
      </TabHeader>

      {products.length === 0 ? (
        <EmptyState title="Add your first product" text="You need a name, a price and one good photo.">
          <button type="button" onClick={onAdd} className={btnPrimary}>Add product</button>
        </EmptyState>
      ) : (
        <>
          {products.length > 5 && (
            <label className="flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-2.5 focus-within:border-brand md:max-w-sm">
              <Search size={18} className="shrink-0 text-muted" />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setShown(20);
                }}
                placeholder="Find a product"
                aria-label="Find a product"
                className="w-full bg-transparent text-sm leading-tight outline-none"
              />
            </label>
          )}

          {matching.length === 0 && <EmptyState title={`No product matches “${search}”`} text="Check the spelling or try a shorter word." />}

          {matching.length > 0 && (
            <ul className="card divide-y divide-line overflow-hidden">
              {matching.slice(0, shown).map((product) => {
                const tag = label(product);
                const isOpen = openComments === product.product_uid;
                const comments = product.comment_count ?? 0;
                const likes = product.reaction_count ?? 0;
                return (
                  <li key={product.product_uid}>
                    <div className="flex items-center gap-3 p-3 md:px-4">
                      <span className="relative flex h-18 w-18 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#eeecea] text-[#a09b97]">
                        {product.image_url ? <Image src={product.image_url} alt="" fill sizes="72px" className="object-cover" /> : <Package size={24} stroke={1.5} />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <Link href={`/product/${product.product_uid}`} className="block truncate text-base font-semibold leading-tight hover:text-brand">{product.title}</Link>
                        <p className="text-sm">
                          <span className="font-bold">{taka(product.price)}</span>
                          {Number(product.discount_percent) > 0 && <span className="ml-2 font-semibold text-emerald-700">{Number(product.discount_percent).toFixed(0)}% off</span>}
                        </p>
                        <p className="flex flex-wrap items-center gap-x-3 text-xs text-muted">
                          {tag && <span className="font-semibold text-amber-800">{tag}</span>}
                          <span>{likes} {likes === 1 ? "like" : "likes"}</span>
                          <button
                            type="button"
                            aria-expanded={isOpen}
                            onClick={() => setOpenComments(isOpen ? null : product.product_uid)}
                            className="cursor-pointer underline decoration-line underline-offset-2 hover:text-brand"
                          >
                            {comments} {comments === 1 ? "comment" : "comments"}
                          </button>
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col sm:flex-row">
                        <button type="button" aria-label={`Edit ${product.title}`} title="Edit" onClick={() => onEdit(product)} className={`${ICON_BUTTON} hover:bg-brand/10 hover:text-brand`}>
                          <EditOne size={20} />
                        </button>
                        <button type="button" aria-label={`Delete ${product.title}`} title="Delete" onClick={() => onDelete(product.product_uid)} className={`${ICON_BUTTON} hover:bg-red-50 hover:text-red-700`}>
                          <Trash size={20} />
                        </button>
                      </div>
                    </div>
                    {isOpen && (
                      <div className="border-t border-line bg-page px-3 py-4 md:px-4">
                        <ProductCommentThread productUid={product.product_uid} shopUid={shopUid} currentUserId={userUid} currentUserRole="seller" />
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          {matching.length > shown && (
            <button type="button" onClick={() => setShown(shown + 20)} className={btnPlain}>Show more products</button>
          )}
        </>
      )}
    </>
  );
}
