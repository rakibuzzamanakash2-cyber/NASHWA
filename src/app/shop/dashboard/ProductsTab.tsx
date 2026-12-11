"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Photo from "@/components/Photo";
import Link from "next/link";
import { Archive, EditOne, Eye, EyeOff, Package, PlusCircle, Search, Trash } from "@mynaui/icons-react";
import ProductCommentThread from "@/app/(nashwa)/home/ProductCommentThread";
import { EmptyState } from "@/components/PageShell";
import { btnPlain, btnPrimary } from "@/lib/buttons";
import { taka } from "@/lib/taka";
import { stockState } from "@/lib/shopControls";
import { useToastStore } from "@/zustand/toastStore";
import { TabHeader } from "./DashboardMenu";
import { useServerText, useT } from "@/i18n/client";
import type { Dict } from "@/i18n/en";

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
  removed_reason?: string | null;
  stock_count?: number | null;
}

interface ProductsTabProps<T extends ShopProduct> {
  products: T[];
  shopUid: string;
  userUid: string;
  onAdd: () => void;
  onEdit: (product: T) => void;
  onDelete: (productUid: string) => void;
}

function label(product: ShopProduct, t: Dict) {
  if (product.status === "removed") return t.moderation.sellerRemoved;
  if (product.status === "hidden") return t.controls.hiddenTag;
  if (product.status === "under_review") return t.moderation.sellerHidden;
  if (product.status === "event_pending") return t.dash.waitingEventApproval;
  if (product.product_type === "preorder") return t.dash.preOrder;
  if (product.product_type === "event") return t.dash.eventProduct;
  return null;
}

const ICON_BUTTON = "flex h-10 w-10 shrink-0 items-center justify-center cursor-pointer text-muted transition-colors";

function StockTag({ stock, t }: { stock: number | null | undefined; t: Dict }) {
  const state = stockState(stock);
  if (state === "untracked") return null;
  if (state === "soldOut") return <span className="font-semibold text-red-700">{t.controls.soldOut}</span>;
  if (state === "few") return <span className="font-semibold text-amber-800">{t.controls.onlyLeft(stock as number)}</span>;
  return <span>{t.controls.inStock(stock as number)}</span>;
}

// A small box under a product to set how many are left
function StockEditor({ initial, busy, onSave, onClose }: {
  initial: number | null | undefined;
  busy: boolean;
  onSave: (stock: number | null) => void;
  onClose: () => void;
}) {
  const t = useT();
  const [value, setValue] = useState(initial == null ? "" : String(initial));
  const number = value.trim() === "" ? null : Number(value);
  const valid = number === null || (Number.isInteger(number) && number >= 0 && number <= 100000);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) onSave(number);
      }}
      className="flex flex-wrap items-end gap-2 border-t border-line bg-page px-3 py-3 md:px-4"
    >
      <label className="flex flex-col gap-1 text-sm font-semibold">
        {t.controls.stockLabel}
        <input
          type="number" inputMode="numeric" min="0" max="100000" step="1" autoFocus
          placeholder={t.controls.stockPlaceholder}
          value={value} onChange={(e) => setValue(e.target.value)}
          className="w-36 rounded-lg border border-line bg-white px-3 py-2 font-normal outline-none focus:border-brand"
        />
      </label>
      <button type="submit" disabled={busy || !valid} className={btnPrimary}>{t.common.save}</button>
      <button type="button" disabled={busy} onClick={() => onSave(0)} className={btnPlain}>{t.controls.markSoldOut}</button>
      <button type="button" disabled={busy} onClick={onClose} className={btnPlain}>{t.common.cancel}</button>
      <p className="w-full text-xs text-muted">{t.controls.stockHint}</p>
    </form>
  );
}

export default function ProductsTab<T extends ShopProduct>({ products, shopUid, userUid, onAdd, onEdit, onDelete }: ProductsTabProps<T>) {
  const t = useT();
  // Nashwa's reasons are saved in English; show them in the seller's language
  const st = useServerText();
  const [search, setSearch] = useState("");
  const [openComments, setOpenComments] = useState<string | null>(null);
  const [shown, setShown] = useState(20);
  const [stockOpen, setStockOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  // Changes show at once; the page reloads its list in the background
  const [changed, setChanged] = useState<Record<string, Partial<ShopProduct>>>({});
  const router = useRouter();
  const addToast = useToastStore((state) => state.addToast);

  const control = async (productUid: string, action: "hide" | "show" | "stock", stock?: number | null) => {
    setBusy(productUid);
    try {
      const res = await fetch("/shop/api/product-controls", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
        body: JSON.stringify({ productUid, action, stock }),
      });
      const data = await res.json();
      if (!res.ok) {
        addToast(data.error || t.common.networkError, "error");
        return;
      }
      setChanged((prev) => ({
        ...prev,
        [productUid]: { ...prev[productUid], ...(action === "stock" ? { stock_count: data.stock } : { status: data.status }) },
      }));
      if (action === "stock") setStockOpen(null);
      addToast(action === "hide" ? t.controls.hiddenToast : action === "show" ? t.controls.shownToast : t.controls.stockSaved, "success");
      router.refresh();
    } catch {
      addToast(t.common.networkError, "error");
    } finally {
      setBusy(null);
    }
  };
  const matching = products.filter((product) => product.title.toLowerCase().includes(search.trim().toLowerCase()));

  return (
    <>
      <TabHeader title={t.dash.products} text={t.dash.productCount(products.length)}>
        <button type="button" onClick={onAdd} className={btnPrimary}>
          <PlusCircle size={18} /> {t.dash.addProduct}
        </button>
      </TabHeader>

      {products.length === 0 ? (
        <EmptyState title={t.dash.addYourFirstProduct} text={t.dash.youNeedNamePrice}>
          <button type="button" onClick={onAdd} className={btnPrimary}>{t.dash.addProduct}</button>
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
                placeholder={t.dash.findProduct}
                aria-label={t.dash.findProduct}
                className="w-full bg-transparent text-sm leading-tight outline-none"
              />
            </label>
          )}

          {matching.length === 0 && <EmptyState title={t.dash.noProductMatchesX(search)} text={t.dash.checkSpellingOrTry} />}

          {matching.length > 0 && (
            <ul className="card divide-y divide-line overflow-hidden">
              {matching.slice(0, shown).map((original) => {
                const product = { ...original, ...changed[original.product_uid] };
                const tag = label(product, t);
                const canControl = product.status === "active" || product.status === "hidden";
                const isOpen = openComments === product.product_uid;
                const comments = product.comment_count ?? 0;
                const likes = product.reaction_count ?? 0;
                return (
                  <li key={product.product_uid}>
                    <div className="flex items-center gap-3 p-3 md:px-4">
                      <span className="relative flex h-18 w-18 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#eeecea] text-[#a09b97]">
                        <Photo src={product.image_url} alt="" fill sizes="72px" className="object-cover" fallback={<Package size={24} stroke={1.5} />} />
                      </span>
                      <div className="min-w-0 flex-1">
                        {product.status === "active" ? (
                          <Link href={`/product/${product.product_uid}`} className="block truncate text-base font-semibold leading-tight hover:text-brand">{product.title}</Link>
                        ) : (
                          <p className="truncate text-base font-semibold leading-tight">{product.title}</p>
                        )}
                        <p className="text-sm">
                          <span className="font-bold">{taka(product.price)}</span>
                          {Number(product.discount_percent) > 0 && <span className="ml-2 font-semibold text-emerald-700">{t.product.percentOff(Number(product.discount_percent).toFixed(0))}</span>}
                        </p>
                        <p className="flex flex-wrap items-center gap-x-3 text-xs text-muted">
                          {tag && <span className={`font-semibold ${product.status === "removed" ? "text-red-700" : "text-amber-800"}`}>{tag}</span>}
                          {canControl && <StockTag stock={product.stock_count} t={t} />}
                          <span>{t.dash.likes(likes)}</span>
                          <button
                            type="button"
                            aria-expanded={isOpen}
                            onClick={() => setOpenComments(isOpen ? null : product.product_uid)}
                            className="cursor-pointer underline decoration-line underline-offset-2 hover:text-brand"
                          >
                            {t.dash.comments(comments)}
                          </button>
                        </p>
                        {product.status === "under_review" && <p className="mt-1 text-xs text-muted">{t.moderation.sellerHiddenNote}</p>}
                        {product.status === "removed" && product.removed_reason && (
                          <p className="mt-1 text-xs text-muted">{t.moderation.reasonLine(st(product.removed_reason))}</p>
                        )}
                      </div>
                      <div className="grid shrink-0 grid-cols-2 sm:flex sm:flex-row">
                        {canControl && (
                          <button
                            type="button"
                            disabled={busy === product.product_uid}
                            aria-label={product.status === "hidden" ? t.controls.showX(product.title) : t.controls.hideX(product.title)}
                            title={product.status === "hidden" ? t.controls.show : t.controls.hide}
                            onClick={() => control(product.product_uid, product.status === "hidden" ? "show" : "hide")}
                            className={`${ICON_BUTTON} hover:bg-brand/10 hover:text-brand disabled:opacity-50`}
                          >
                            {product.status === "hidden" ? <Eye size={20} /> : <EyeOff size={20} />}
                          </button>
                        )}
                        {canControl && (
                          <button
                            type="button"
                            aria-expanded={stockOpen === product.product_uid}
                            aria-label={t.controls.stockX(product.title)}
                            title={t.controls.stockLabel}
                            onClick={() => setStockOpen(stockOpen === product.product_uid ? null : product.product_uid)}
                            className={`${ICON_BUTTON} hover:bg-brand/10 hover:text-brand`}
                          >
                            <Archive size={20} />
                          </button>
                        )}
                        {/* A product Nashwa took down can only be deleted */}
                        {product.status !== "removed" && <button type="button" aria-label={t.dash.editX(product.title)} title={t.dash.edit} onClick={() => onEdit(product)} className={`${ICON_BUTTON} hover:bg-brand/10 hover:text-brand`}>
                          <EditOne size={20} />
                        </button>}
                        <button type="button" aria-label={t.dash.deleteX(product.title)} title={t.dash.delete} onClick={() => onDelete(product.product_uid)} className={`${ICON_BUTTON} hover:bg-red-50 hover:text-red-700`}>
                          <Trash size={20} />
                        </button>
                      </div>
                    </div>
                    {stockOpen === product.product_uid && (
                      <StockEditor
                        initial={product.stock_count}
                        busy={busy === product.product_uid}
                        onSave={(stock) => control(product.product_uid, "stock", stock)}
                        onClose={() => setStockOpen(null)}
                      />
                    )}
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
            <button type="button" onClick={() => setShown(shown + 20)} className={btnPlain}>{t.dash.showMoreProducts}</button>
          )}
        </>
      )}
    </>
  );
}
