"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Search } from "@mynaui/icons-react";
import { PlainPhoto } from "@/components/Photo";
import { useT } from "@/i18n/client";

// One line in the quick results list
interface QuickResult {
  type: "product" | "shop" | "university" | "event";
  id: string;
  title: string;
  subtitle?: string;
  image_url?: string | null;
}

// What /api/search sends back (only the fields used here)
interface SearchResponse {
  products?: { product_uid: string; title: string; shop_name: string; image_url: string | null }[];
  shops?: { shop_uid: string; shop_name: string; university_name?: string | null; shop_location?: string | null; profile_photo_url: string | null }[];
  communities?: { university_uid: string; university_name: string; logo_url: string | null }[];
  events?: { event_uid: string; title: string; venue: string; image_url: string | null }[];
}

export default function SearchBar() {
  const t = useT();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<QuickResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const ref = useRef<HTMLDivElement>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const handleChange = (val: string) => {
    setQuery(val);
    if (timerRef.current) clearTimeout(timerRef.current);
    if (!val.trim()) {
      setResults([]);
      setOpen(false);
      return;
    }
    timerRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const r = await fetch(`/api/search?q=${encodeURIComponent(val)}`);
        const d: SearchResponse = await r.json();
        setResults([
          ...(d.products || []).slice(0, 4).map((p): QuickResult => ({
            type: "product", id: p.product_uid, title: p.title, subtitle: p.shop_name, image_url: p.image_url,
          })),
          ...(d.shops || []).slice(0, 3).map((s): QuickResult => ({
            type: "shop", id: s.shop_uid, title: s.shop_name, subtitle: s.university_name || s.shop_location || undefined, image_url: s.profile_photo_url,
          })),
          ...(d.communities || []).slice(0, 2).map((u): QuickResult => ({
            type: "university", id: u.university_uid, title: u.university_name, image_url: u.logo_url,
          })),
          ...(d.events || []).slice(0, 2).map((e): QuickResult => ({
            type: "event", id: e.event_uid, title: e.title, subtitle: e.venue, image_url: e.image_url,
          })),
        ]);
        setOpen(true);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 380);
  };

  const handleSubmit = (e: React.FormEvent | React.MouseEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setOpen(false);
    router.push(`/search?q=${encodeURIComponent(query)}`);
  };

  const typeLabel: Record<string, { label: string; color: string; bg: string; border: string }> = {
    product:    { label: t.search.product,    color: "text-brand", bg: "bg-brand/10",    border: "border-brand/20" },
    shop:       { label: t.search.shop,       color: "text-purple-600", bg: "bg-purple-50",       border: "border-purple-100" },
    university: { label: t.search.university, color: "text-cyan-600", bg: "bg-cyan-50",       border: "border-cyan-100" },
    event:      { label: t.search.event,      color: "text-amber-600", bg: "bg-amber-50",      border: "border-amber-100" },
    category:   { label: t.search.category,  color: "text-green-600", bg: "bg-green-50",      border: "border-green-100" },
  };

  return (
    <div ref={ref} className="relative">
      <form
        onSubmit={handleSubmit}
     className="w-full px-2 flex justify-center items-center rounded-full shadow-sm shadow-[#e6e6e6] border border-white bg-[#f4f4f4] focus-within:border-brand focus-within:bg-white focus-within:shadow-none transition-colors duration-300" >
        <input
          type="text"
          value={query}
          onChange={(e) => handleChange(e.target.value)}
          onFocus={() => results.length > 0 && setOpen(true)}
          placeholder={t.search.placeholder}
          aria-label={t.search.placeholder}
          required
        className="w-full px-2 py-1.5 outline-none placeholder:text-xs placeholder:text-[#787878] bg-transparent"
     />

        {loading && (
          <div className="mr-1.5 w-3.5 h-3.5 border-2 border-gray-300 border-t-brand rounded-full animate-spin shrink-0" />
        )}

        <button
          type="submit"
          aria-label={t.search.searchButton}
          className="relative after:absolute after:-inset-2 after:content-[''] p-1 rounded-full cursor-pointer text-brand hover:bg-brand hover:text-white transition-colors duration-300 flex items-center justify-center shrink-0"
        >
          <Search stroke={2} size={16} />
        </button>
      </form>

      {open && results.length > 0 && (
        <div className="absolute top-[calc(100%+6px)] left-0 right-0 bg-white border border-line rounded-lg shadow-md z-[300] overflow-hidden">
          {results.map((r, i) => {
            const t = typeLabel[r.type] || { label: r.type, color: "text-gray-600", bg: "bg-gray-50", border: "border-line" };
            return (
              <button
                key={i}
                onClick={() => {
                  setOpen(false);
                  setQuery(r.title);
                  if (r.type === "product") router.push(`/product/${r.id}`);
                  else if (r.type === "shop") router.push(`/shop/${r.id}`);
                  else if (r.type === "university") router.push(`/university/${r.id}`);
                  else if (r.type === "event") router.push(`/feasts-events/${r.id}`);
                  else router.push(`/search?q=${encodeURIComponent(r.title)}`);
                }}
                className="flex items-center gap-2.5 w-full px-3 py-2 text-left bg-white border-b border-line last:border-b-0 hover:bg-[#f4f4f4] transition-colors cursor-pointer"
              >
                {r.image_url && (
                  <div className="w-8 h-8 rounded overflow-hidden shrink-0 bg-[#f4f4f4] relative">
                    <PlainPhoto src={r.image_url} alt="" className="w-full h-full object-cover" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-[#1a1a1a] truncate">
                    {r.title}
                  </p>
                  {r.subtitle && <p className="text-2xs text-muted mt-0.5">{r.subtitle}</p>}
                </div>
                <span className={`text-2xs font-bold ${t.color} ${t.bg} px-1.5 py-0.5 rounded-full shrink-0 border ${t.border}`}>
                  {t.label}
                </span>
              </button>
            );
          })}
          <button
            onClick={handleSubmit}
            className="flex items-center gap-2 w-full px-3 py-2.5 bg-[#fdf0ef] border-t border-line text-xs font-semibold text-brand hover:bg-brand hover:text-white transition-all cursor-pointer"
          >
            <Search size={14} />
            <span>{t.search.viewAll(query)}</span>
          </button>
        </div>
      )}
    </div>
  );
}
