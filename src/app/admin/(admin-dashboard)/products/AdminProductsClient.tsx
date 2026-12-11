"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Photo from "@/components/Photo";
import { Package, Search } from "@mynaui/icons-react";
import { TabHeader } from "@/app/shop/dashboard/DashboardMenu";
import { EmptyState } from "@/components/PageShell";
import { taka } from "@/lib/taka";
import { PRODUCT_FILTERS, type ProductFilter } from "@/lib/productFilters";
import { adminDate } from "../../component/AdminTabs";
import ModerationActions from "../../component/ModerationActions";
import { useLang, useServerText, useT } from "@/i18n/client";

interface AdminProduct {
  product_uid: string;
  title: string;
  price: string;
  status: string;
  removed_by: string | null;
  removed_reason: string | null;
  removed_at: string | null;
  shop_uid: string;
  shop_name: string;
  image: string | null;
  open_reports: number;
  all_reports: number;
}

// Every product on Nashwa, to find and act on any of them
export default function AdminProductsClient() {
  const t = useT();
  const lang = useLang();
  const st = useServerText();
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState(""); // the query, once typing pauses
  const [filter, setFilter] = useState<ProductFilter>("all");
  const [products, setProducts] = useState<AdminProduct[] | null>(null);
  const [version, setVersion] = useState(0); // bumped after a decision, to reload

  useEffect(() => {
    const timer = setTimeout(() => setSearch(query), 300);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    let current = true;
    fetch(`/admin/api/products?q=${encodeURIComponent(search)}&filter=${filter}`)
      .then((res) => (res.ok ? res.json() : { products: [] }))
      .then((data) => current && setProducts(data.products))
      .catch(() => current && setProducts([]));
    return () => {
      current = false;
    };
  }, [search, filter, version]);

  const filterName: Record<ProductFilter, string> = {
    all: t.moderation.filterAll,
    reported: t.moderation.filterReported,
    review: t.moderation.filterReview,
    removed: t.moderation.filterRemoved,
  };
  const statusName: Record<string, string> = {
    active: t.moderation.statusActive,
    under_review: t.moderation.statusReview,
    event_pending: t.moderation.statusEvent,
    removed: t.moderation.statusRemoved,
    blocked: t.moderation.statusBlocked,
  };
  const statusStyle: Record<string, string> = {
    active: "bg-emerald-50 text-emerald-800",
    under_review: "bg-amber-50 text-amber-800",
    removed: "bg-red-50 text-red-700",
  };

  return (
    <>
      <TabHeader title={t.moderation.title} text={t.moderation.intro} />

      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <label className="flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-2.5 focus-within:border-brand md:w-80">
          <Search size={18} className="shrink-0 text-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.moderation.search}
            aria-label={t.moderation.searchLabel}
            className="w-full bg-transparent text-sm leading-tight outline-none"
          />
        </label>
        <div role="radiogroup" aria-label={t.moderation.searchLabel} className="flex w-fit flex-wrap gap-1 rounded-xl border border-line bg-white p-1">
          {PRODUCT_FILTERS.map((option) => (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={filter === option}
              onClick={() => setFilter(option)}
              className={`min-h-9 rounded-lg px-3 text-sm cursor-pointer ${filter === option ? "bg-brand font-semibold text-white" : "text-muted hover:bg-page"}`}
            >
              {filterName[option]}
            </button>
          ))}
        </div>
      </div>

      {products === null ? null : products.length === 0 ? (
        <EmptyState title={t.moderation.nothingFound} text={t.moderation.nothingFoundText} />
      ) : (
        <ul className="card divide-y divide-line overflow-hidden">
          {products.map((product) => (
            <li key={product.product_uid} className="flex flex-wrap items-start gap-x-4 gap-y-3 px-4 py-3.5 text-sm md:px-5">
              <span className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#eeecea] text-[#a09b97]">
                <Photo src={product.image} alt="" fill sizes="56px" className="object-cover" fallback={<Package size={22} stroke={1.5} />} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-bold leading-tight">
                  {product.status === "active" ? (
                    <Link href={`/product/${product.product_uid}`} target="_blank" className="hover:text-brand">{product.title}</Link>
                  ) : (
                    product.title
                  )}
                </p>
                <p className="text-xs text-muted">{product.shop_name}, {taka(product.price)}</p>
                <p className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                  <span className={`rounded px-1.5 py-0.5 font-semibold ${statusStyle[product.status] ?? "bg-page text-muted"}`}>
                    {statusName[product.status] ?? product.status}
                  </span>
                  {product.open_reports > 0 && <span className="font-semibold">{t.moderation.openReports(product.open_reports)}</span>}
                  {product.all_reports > 0 && product.open_reports === 0 && <span className="text-muted">{t.moderation.allReports(product.all_reports)}</span>}
                </p>
                {product.status === "removed" && product.removed_at && (
                  <p className="mt-1 text-xs text-muted">{t.moderation.removedOn(adminDate(product.removed_at, lang), st(product.removed_reason ?? ""))}</p>
                )}
              </div>
              <div className="w-full md:w-auto">
                <ModerationActions
                  productUid={product.product_uid}
                  title={product.title}
                  status={product.status}
                  removedBy={product.removed_by}
                  openReports={product.open_reports}
                  onDone={() => setVersion((v) => v + 1)}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
