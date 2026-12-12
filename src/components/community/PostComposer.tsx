"use client";

import { useEffect, useRef, useState } from "react";
import { Image as ImageIcon, Tag, X } from "@mynaui/icons-react";
import { PlainPhoto } from "@/components/Photo";
import { btnPrimary } from "@/lib/buttons";
import { taka } from "@/lib/taka";
import { uploadImageToCloudinary } from "@/lib/cloudinary-upload";
import { useToastStore } from "@/zustand/toastStore";
import { useT } from "@/i18n/client";
import type { PostKind } from "@/lib/community";
import { KIND_STYLE, PEOPLE_KINDS, kindLabel } from "./kinds";

const BODY_MAX = 2000;
const IMAGES_MAX = 4;

type TaggedProduct = { product_uid: string; title: string; price: string; image_url: string | null; shop_name: string };

interface PostComposerProps {
  /** Campus id, or null for the all-Nashwa board */
  board: string | null;
  /** The person owns an approved shop, so "Shop update" is offered */
  canPostAsShop: boolean;
  onPosted: () => void;
}

// Writing a post: what kind it is, the text, up to 4 photos and a product
export default function PostComposer({ board, canPostAsShop, onPosted }: PostComposerProps) {
  const t = useT();
  const addToast = useToastStore((s) => s.addToast);
  const fileRef = useRef<HTMLInputElement>(null);
  const [kind, setKind] = useState<PostKind>("discussion");
  const [body, setBody] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [product, setProduct] = useState<TaggedProduct | null>(null);
  const [tagging, setTagging] = useState(false);
  const [sending, setSending] = useState(false);
  const [open, setOpen] = useState(false);

  const kinds: PostKind[] = canPostAsShop ? [...PEOPLE_KINDS, "shop_update"] : PEOPLE_KINDS;

  const addPhotos = async (files: FileList | null) => {
    if (!files?.length) return;
    const room = IMAGES_MAX - images.length;
    if (room <= 0) return addToast(t.community.photoLimit, "error");
    setUploading(true);
    try {
      for (const file of Array.from(files).slice(0, room)) {
        if (file.size > 10 * 1024 * 1024) {
          addToast(t.dash.chooseFileSmallerThan, "error");
          continue;
        }
        const url = await uploadImageToCloudinary(file, "nashwa_community");
        setImages((prev) => [...prev, url].slice(0, IMAGES_MAX));
      }
    } catch (error) {
      addToast((error instanceof Error && error.message) || t.community.failed, "error");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const submit = async () => {
    if (!body.trim()) return addToast(t.community.writeFirst, "error");
    setSending(true);
    try {
      const res = await fetch("/api/community/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
        body: JSON.stringify({ board: board ?? "all", kind, body, imageUrls: images, productUid: product?.product_uid }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || t.community.failed);
      setBody("");
      setImages([]);
      setProduct(null);
      setKind("discussion");
      setOpen(false);
      addToast(t.community.posted, "success");
      onPosted();
    } catch (error) {
      addToast((error instanceof Error && error.message) || t.community.failed, "error");
    } finally {
      setSending(false);
    }
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="card w-full px-4 py-3.5 text-left text-sm text-muted hover:border-brand cursor-text"
      >
        {t.community.placeholder}
      </button>
    );
  }

  return (
    <div className="card flex flex-col gap-3 p-3.5 md:p-4">
      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={t.community.kindLabel}>
        {kinds.map((k) => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={kind === k}
            onClick={() => setKind(k)}
            className={`rounded-full border px-3 py-1 text-xs font-semibold cursor-pointer ${
              kind === k ? `${KIND_STYLE[k]} border-current` : "border-line text-muted hover:border-brand"
            }`}
          >
            {kindLabel(t, k)}
          </button>
        ))}
      </div>

      <textarea
        autoFocus
        value={body}
        maxLength={BODY_MAX}
        onChange={(e) => setBody(e.target.value)}
        rows={4}
        aria-label={t.community.placeholder}
        placeholder={t.community.hints[kind]}
        className="w-full resize-y rounded-lg border border-line bg-white px-3 py-2.5 text-sm outline-none focus:border-brand"
      />

      {images.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {images.map((url) => (
            <span key={url} className="relative h-20 w-20 overflow-hidden rounded-lg bg-[#eeecea]">
              <PlainPhoto src={url} alt="" className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => setImages((prev) => prev.filter((u) => u !== url))}
                aria-label={t.community.removePhoto}
                className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white cursor-pointer"
              >
                <X size={14} />
              </button>
            </span>
          ))}
        </div>
      )}

      {product && (
        <div className="flex items-center gap-3 rounded-lg border border-line p-2">
          <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded bg-[#eeecea]">
            <PlainPhoto src={product.image_url} alt="" className="h-full w-full object-cover" />
          </span>
          <span className="min-w-0 flex-1 text-sm">
            <span className="block truncate font-semibold">{product.title}</span>
            <span className="text-xs text-muted">{taka(product.price)}, {product.shop_name}</span>
          </span>
          <button type="button" onClick={() => setProduct(null)} aria-label={t.community.removeProduct} className="p-1 text-muted hover:text-brand cursor-pointer">
            <X size={16} />
          </button>
        </div>
      )}

      {tagging && !product && <ProductSearch onPick={(p) => { setProduct(p); setTagging(false); }} onClose={() => setTagging(false)} />}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={uploading || images.length >= IMAGES_MAX}
          onClick={() => fileRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-muted hover:bg-page hover:text-brand cursor-pointer disabled:opacity-50"
        >
          <ImageIcon size={18} /> {uploading ? t.community.uploading : t.community.addPhotos}
        </button>
        {!product && (
          <button
            type="button"
            onClick={() => setTagging((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-muted hover:bg-page hover:text-brand cursor-pointer"
          >
            <Tag size={18} /> {t.community.tagProduct}
          </button>
        )}
        <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" aria-label={t.community.addPhotos} onChange={(e) => addPhotos(e.target.files)} />
        <span className="ml-auto text-2xs text-muted">{body.length}/{BODY_MAX}</span>
        <button type="button" onClick={() => setOpen(false)} className="px-2.5 py-1.5 text-sm text-muted hover:text-brand cursor-pointer">{t.dash.cancel}</button>
        <button type="button" disabled={sending || uploading} onClick={submit} className={btnPrimary}>
          {sending ? t.community.posting : t.community.post}
        </button>
      </div>
      {kind === "shop_update" && <p className="text-2xs text-muted">{t.community.shopUpdateRule}</p>}
    </div>
  );
}

// Search-as-you-type over products on Nashwa, to show one in a post
function ProductSearch({ onPick, onClose }: { onPick: (product: TaggedProduct) => void; onClose: () => void }) {
  const t = useT();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<TaggedProduct[]>([]);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) return;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
        const data = await res.json();
        setResults((data.products ?? []).slice(0, 6));
      } catch {
        setResults([]);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [query]);

  return (
    <div className="flex flex-col gap-1.5 rounded-lg border border-line p-2">
      <div className="flex items-center gap-2">
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Escape" && onClose()}
          placeholder={t.community.searchProduct}
          aria-label={t.community.searchProduct}
          className="w-full rounded border border-line px-2.5 py-1.5 text-sm outline-none focus:border-brand"
        />
        <button type="button" onClick={onClose} aria-label={t.dash.cancel} className="p-1 text-muted hover:text-brand cursor-pointer"><X size={16} /></button>
      </div>
      {query.trim().length >= 2 && (results.length === 0 ? (
        <p className="px-1 py-2 text-xs text-muted">{t.filter.noResults}</p>
      ) : (
        <ul className="flex flex-col">
          {results.map((p) => (
            <li key={p.product_uid}>
              <button type="button" onClick={() => onPick(p)} className="flex w-full items-center gap-2.5 rounded px-1.5 py-1.5 text-left hover:bg-page cursor-pointer">
                <span className="relative h-9 w-9 shrink-0 overflow-hidden rounded bg-[#eeecea]">
                  <PlainPhoto src={p.image_url} alt="" className="h-full w-full object-cover" />
                </span>
                <span className="min-w-0 text-sm">
                  <span className="block truncate font-semibold">{p.title}</span>
                  <span className="text-xs text-muted">{taka(p.price)}, {p.shop_name}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}
