"use client";


import { taka } from "@/lib/taka";
import { useState, useEffect } from "react";
import Photo from "@/components/Photo";
import { shareLink, useLang, useT } from "@/i18n/client";
import { categoryName } from "@/i18n/category";
import ProductPhoto from "@/components/ProductPhoto";
import Link from "next/link";
import { useToastStore } from "@/zustand/toastStore";
import { connectSocket } from "@/lib/socket-client";
import ProductCommentThread from "./ProductCommentThread";
import type { FeedProduct } from "./HomeFeedClient";
import {
  UserPlus,
  Heart,
  Message,
  Share,
  Bookmark,
  Star,
  DotsVertical,
} from "@mynaui/icons-react";

interface Props {
  product: FeedProduct;
  currentUserId: string | null;
  currentUserRole: string | null;
  isFollowing: boolean;
  isSaved: boolean;
  hasReacted: boolean;
  onFollowChange: (shopUid: string, following: boolean) => void;
  onSaveChange: (prodUid: string, saved: boolean) => void;
  onReactChange: (prodUid: string, reacted: boolean) => void;
  hideFollowButton?: boolean;
}

export default function ProductCard({
  product,
  currentUserId,
  currentUserRole,
  isFollowing,
  isSaved,
  hasReacted,
  onFollowChange,
  onSaveChange,
  onReactChange,
  hideFollowButton = false,
}: Props) {
  const t = useT();
  const lang = useLang();
  const addToast = useToastStore((s) => s.addToast);
  const [showComments, setShowComments] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const [likeCount, setLikeCount] = useState(product.like_count || 0);
  const [reportText, setReportText] = useState("");
  const [reportLoading, setReportLoading] = useState(false);

  const images =
    Array.isArray(product.image_urls) && product.image_urls.length > 0
      ? product.image_urls
      : product.image_url
      ? [product.image_url]
      : [];

  const discountedPrice = Number(product.price);
  const originalPrice = product.original_price ? Number(product.original_price) : null;
  const hasDiscount = product.discount_percent && Number(product.discount_percent) > 0;
  const isPreorder = product.product_type === "preorder";

  // Real-time like sync
  useEffect(() => {
    const socket = connectSocket();
    socket.emit("join:product", { productId: product.product_uid });
    const onLike = (d: { productId: string; count: number }) => {
      if (d.productId === product.product_uid) setLikeCount(d.count);
    };
    socket.on("product:like", onLike);
    // Remove only this card's listener; the other cards keep theirs
    return () => {
      socket.off("product:like", onLike);
    };
  }, [product.product_uid]);

  const handleReact = async () => {
    if (!currentUserId) {
      addToast(t.card.signInLike, "error");
      return;
    }
    const prev = hasReacted;
    setLikeCount((n) => (prev ? n - 1 : n + 1));
    onReactChange(product.product_uid, !prev);
    try {
      const r = await fetch(`/api/products/${product.product_uid}/reactions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
      });
      if (!r.ok) {
        setLikeCount((n) => (prev ? n + 1 : n - 1));
        onReactChange(product.product_uid, prev);
      }
    } catch {
      setLikeCount((n) => (prev ? n + 1 : n - 1));
      onReactChange(product.product_uid, prev);
    }
  };

  const handleSave = async () => {
    if (!currentUserId) {
      addToast(t.card.signInSave, "error");
      return;
    }
    const prev = isSaved;
    onSaveChange(product.product_uid, !prev);
    try {
      const res = await fetch(`/api/products/${product.product_uid}/save`, {
        method: "POST",
        headers: { "X-Requested-With": "XMLHttpRequest" },
      });
      if (!res.ok) throw new Error("Save failed");
      addToast(!prev ? t.card.saved : t.card.unsaved, "success");
      window.dispatchEvent(new Event("saved-posts:updated"));
    } catch {
      addToast(t.card.saveFailed, "error");
      onSaveChange(product.product_uid, prev);
    }
  };

  const handleShare = () => {
    const url = shareLink(`/product/${product.product_uid}`, lang);
    navigator.clipboard
      .writeText(url)
      .then(() => addToast(t.card.linkCopied, "success"))
      .catch(() => {});
    fetch(`/api/products/${product.product_uid}/share`, {
      method: "POST",
      headers: { "X-Requested-With": "XMLHttpRequest" },
    }).catch(() => {});
  };

  const handleFollow = async () => {
    if (!currentUserId) {
      addToast(t.card.signInFollow, "error");
      return;
    }
    const prev = isFollowing;
    onFollowChange(product.shop_uid, !prev);
    try {
      const res = await fetch(`/api/shops/${product.shop_uid}/follow`, {
        method: "POST",
        headers: { "X-Requested-With": "XMLHttpRequest" },
      });
      if (!res.ok) throw new Error("Follow failed");
      addToast(
        !prev ? t.card.nowFollowing(product.shop_name) : t.card.unfollowed(product.shop_name),
        "success"
      );
    } catch {
      addToast(t.card.updateFailed, "error");
      onFollowChange(product.shop_uid, prev);
    }
  };

  const handleReport = async () => {
    if (!reportText.trim()) return;
    setReportLoading(true);
    try {
      const r = await fetch("/api/reports", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
        body: JSON.stringify({
          productUid: product.product_uid,
          reason: reportText,
        }),
      });
      if (r.ok) {
        addToast(t.card.reportSent, "success");
        setShowReport(false);
        setReportText("");
      } else {
        const d = await r.json();
        addToast(d.message || t.card.reportFailed, "error");
      }
    } catch {
      addToast(t.common.networkError, "error");
    } finally {
      setReportLoading(false);
    }
  };

  return (
    <article className="bg-white rounded-2xl border border-line overflow-hidden">
      {/* Header */}
      <div className="flex justify-between items-start px-3 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link href={`/shop/${product.shop_uid}`} className="shrink-0">
            <div className="w-12 h-12 rounded-full overflow-hidden bg-[#fdf0ef] border border-line flex items-center justify-center relative">
              <Photo
                src={product.shop_profile_photo_url}
                alt={product.shop_name}
                width={48}
                height={48}
                className="w-full h-full object-cover"
                fallback={<span className="text-lg font-bold text-brand">{product.shop_name[0]?.toUpperCase()}</span>}
              />
            </div>
          </Link>

          <div className="min-w-0 flex flex-col">
            <Link
              href={`/shop/${product.shop_uid}`}
              className="text-base font-bold hover:text-brand truncate leading-tight"
            >
              {product.shop_name}
            </Link>
            <p className="text-xs text-muted leading-tight truncate">
              {product.shop_university_name || product.shop_location}
            </p>
          </div>
        </div>

        <div className="flex justify-center items-center gap-2 shrink-0">
          {!hideFollowButton && (
            <button
              onClick={handleFollow}
              className={`flex justify-center items-center gap-1 px-3 py-1.5 leading-none rounded-full border text-xs font-semibold transition-all cursor-pointer ${
                isFollowing
                  ? "border-brand bg-brand text-white hover:bg-white hover:text-brand"
                  : "border-line text-muted hover:border-brand hover:text-brand"
              }`}
            >
              <UserPlus size={14} />
              {isFollowing ? t.card.following : t.card.follow}
            </button>
          )}
          <button
            onClick={() => setShowReport(true)}
            aria-label={t.card.report}
            title={t.card.report}
            className="flex justify-center items-center gap-1 p-1.5 leading-none rounded-full border border-line text-muted hover:border-brand hover:text-brand transition cursor-pointer"
          >
            <DotsVertical size={18} stroke={2.5} />
          </button>
        </div>
      </div>

      {/* Caption */}
      {product.description && (
      <div className="px-3 pb-2">
        <p
          className={`text-xs text-[#1a1a1a] ${
            showMore ? "" : "line-clamp-2"
          }`}
        >
          {product.description}
        </p>
        {(product.description?.length ?? 0) > 120 && (
          <button
            onClick={() => setShowMore(!showMore)}
            className="text-2xs font-bold text-brand hover:underline mt-1 cursor-pointer"
          >
            {showMore ? t.card.seeLess : t.card.seeMore}
          </button>
        )}
      </div>
      )}

      {/* Content: the photo and the name both open the product */}
      <div className="p-3 pt-0">
        <div className="flex gap-4 flex-col sm:flex-row">
          <Link href={`/product/${product.product_uid}`} className="block w-full sm:w-56 shrink-0">
            <div className="w-full h-56 sm:h-44 bg-[#eeecea] rounded-lg overflow-hidden relative">
              {isPreorder && (
                <span className="absolute top-2 left-2 z-10 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-2xs font-semibold leading-none">
                  {t.card.preorder}
                </span>
              )}
              {product.stock_count === 0 && (
                <span className="absolute top-2 right-2 z-10 px-2.5 py-1 rounded-full bg-[#1a1a1a]/80 text-white text-2xs font-semibold leading-none">
                  {t.controls.soldOut}
                </span>
              )}
              {images.length > 1 && (
                <span className="absolute bottom-2 right-2 z-10 px-2 py-1 rounded-full bg-black/60 text-white text-2xs font-semibold leading-none">
                  {t.card.photos(images.length)}
                </span>
              )}
              <ProductPhoto
                src={images[0]}
                alt={product.title}
                sizes="(max-width: 768px) 60vw, 280px"
                className="object-cover transition-transform duration-300 hover:scale-105"
              />
            </div>
          </Link>

          <div className="flex flex-col flex-1 min-w-0 gap-1">
            <Link
              href={`/product/${product.product_uid}`}
              className="text-base font-semibold leading-snug hover:text-brand line-clamp-2"
            >
              {product.title}
            </Link>
            <p className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-xl font-bold">{taka(discountedPrice)}</span>
              {hasDiscount && originalPrice && (
                <>
                  <span className="text-sm text-muted line-through">{taka(originalPrice)}</span>
                  <span className="text-sm font-semibold text-emerald-700">
                    {t.card.off(Number(product.discount_percent).toFixed(0))}
                  </span>
                </>
              )}
            </p>
            <p className="flex flex-wrap items-center gap-x-3 text-xs text-muted">
              <span className="inline-flex items-center gap-1">
                <Star size={13} fill={Number(product.avg_rating) ? "#b3504a" : "none"} className="text-brand" />
                {Number(product.avg_rating) ? Number(product.avg_rating).toFixed(1) : t.common.noReviews}
              </span>
              {product.sold_count > 0 && <span>{t.card.sold(product.sold_count)}</span>}
              {product.category && <span>{categoryName(t, product.category)}</span>}
            </p>
          </div>
        </div>
      </div>

      {/* One row of actions; likes and comments show their counts */}
      <footer className="flex items-center gap-1 border-t border-line px-2 py-1.5 text-sm text-muted">
        <button
          onClick={handleReact}
          className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 hover:bg-brand/5 hover:text-brand transition-colors cursor-pointer ${
            hasReacted ? "text-brand" : ""
          }`}
          aria-label={hasReacted ? t.card.unlike : t.card.like}
          aria-pressed={hasReacted}
        >
          <Heart size={19} fill={hasReacted ? "#b3504a" : "none"} />
          {likeCount > 0 && <span>{likeCount}</span>}
        </button>
        <button
          onClick={() => setShowComments(!showComments)}
          className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 hover:bg-brand/5 hover:text-brand transition-colors cursor-pointer ${
            showComments ? "text-brand" : ""
          }`}
          aria-label={t.card.comments}
          aria-expanded={showComments}
        >
          <Message size={19} />
          {product.comment_count > 0 && <span>{product.comment_count}</span>}
        </button>
        <button
          onClick={handleShare}
          className="ml-auto flex items-center rounded-lg p-2 hover:bg-brand/5 hover:text-brand transition-colors cursor-pointer"
          title={t.card.share}
          aria-label={t.card.share}
        >
          <Share size={19} />
        </button>
        <button
          onClick={handleSave}
          className={`flex items-center rounded-lg p-2 hover:bg-brand/5 hover:text-brand transition-colors cursor-pointer ${
            isSaved ? "text-brand" : ""
          }`}
          title={isSaved ? t.card.savedBtn : t.card.saveBtn}
          aria-label={isSaved ? t.card.savedBtn : t.card.saveBtn}
          aria-pressed={isSaved}
        >
          <Bookmark size={19} fill={isSaved ? "#b3504a" : "none"} />
        </button>
      </footer>

      {/* Comments section */}
      {showComments && (
        <div className="border-t border-line p-4 bg-gray-50/20">
          <ProductCommentThread
            productUid={product.product_uid}
            shopUid={product.shop_uid}
            currentUserId={currentUserId}
            currentUserRole={currentUserRole}
            shopOwnerUid={product.shop_owner_uid}
          />
        </div>
      )}

      {/* Report Modal */}
      {showReport && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-[2px] z-[1000] flex items-center justify-center p-4"
          onClick={(e) => e.target === e.currentTarget && setShowReport(false)}
        >
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm overflow-hidden flex flex-col">
            <div className="px-5 py-4 border-b border-line flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#1a1a1a]">{t.card.report}</h3>
              <button
                onClick={() => setShowReport(false)}
                className="text-xl text-muted hover:text-gray-600 cursor-pointer"
              >
                ×
              </button>
            </div>
            <div className="p-5 flex flex-col gap-3">
              <p className="text-xs text-muted">{t.card.reportQuestion}</p>
              {[t.card.reasonSpam, t.card.reasonInappropriate, t.card.reasonFake, t.card.reasonCounterfeit, t.categories.Other].map((reason) => (
                <button
                  key={reason}
                  onClick={() => setReportText(reason)}
                  className={`w-full text-left px-3 py-2 text-xs border rounded transition-all cursor-pointer ${
                    reportText === reason
                      ? "border-brand bg-[#fdf0ef] font-bold text-brand"
                      : "border-line text-gray-700 hover:border-brand"
                  }`}
                >
                  {reason}
                </button>
              ))}
              <textarea
                value={reportText}
                onChange={(e) => setReportText(e.target.value)}
                placeholder={t.card.describe}
                rows={3}
                className="w-full px-3 py-2 text-xs border border-line rounded focus:border-brand outline-none resize-none bg-white text-[#1a1a1a]"
              />
              <div className="flex gap-2 justify-end mt-2">
                <button
                  onClick={() => setShowReport(false)}
                  className="px-3 py-1.5 text-xs font-semibold text-gray-600 border border-line rounded hover:bg-gray-50 cursor-pointer"
                >
                  {t.common.cancel}
                </button>
                <button
                  onClick={handleReport}
                  disabled={!reportText.trim() || reportLoading}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-brand rounded hover:bg-brand-dark transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {reportLoading ? t.common.loading : t.card.sendReport}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}
