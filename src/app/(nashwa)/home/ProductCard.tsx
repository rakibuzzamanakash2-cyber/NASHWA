"use client";


import { taka } from "@/lib/taka";
import { useState, useEffect } from "react";
import Image from "next/image";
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
  const addToast = useToastStore((s) => s.addToast);
  const [showComments, setShowComments] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const [activeImg, setActiveImg] = useState(0);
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
    socket.on("product:like", (d: { productId: string; count: number }) => {
      if (d.productId === product.product_uid) setLikeCount(d.count);
    });
    return () => {
      socket.off("product:like");
    };
  }, [product.product_uid]);

  const handleReact = async () => {
    if (!currentUserId) {
      addToast("Please sign in to like posts", "error");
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
      addToast("Please sign in to save posts", "error");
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
      addToast(!prev ? "Saved!" : "Removed from saved", "success");
      window.dispatchEvent(new Event("saved-posts:updated"));
    } catch {
      addToast("Could not save. Try again.", "error");
      onSaveChange(product.product_uid, prev);
    }
  };

  const handleShare = () => {
    const url = `${window.location.origin}/product/${product.product_uid}`;
    navigator.clipboard
      .writeText(url)
      .then(() => addToast("Link copied!", "success"))
      .catch(() => {});
    fetch(`/api/products/${product.product_uid}/share`, {
      method: "POST",
      headers: { "X-Requested-With": "XMLHttpRequest" },
    }).catch(() => {});
  };

  const handleFollow = async () => {
    if (!currentUserId) {
      addToast("Please sign in to follow shops", "error");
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
        !prev ? `Following ${product.shop_name}` : `Unfollowed ${product.shop_name}`,
        "success"
      );
    } catch {
      addToast("Could not update. Try again.", "error");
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
        addToast("Report sent. Thank you!", "success");
        setShowReport(false);
        setReportText("");
      } else {
        const d = await r.json();
        addToast(d.message || "Failed to report", "error");
      }
    } catch {
      addToast("Network error", "error");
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
              {product.shop_profile_photo_url ? (
                <Image
                  src={product.shop_profile_photo_url}
                  alt={product.shop_name}
                  width={48}
                  height={48}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-lg font-bold text-brand">
                  {product.shop_name[0]?.toUpperCase()}
                </span>
              )}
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
              {isFollowing ? "Following" : "Follow"}
            </button>
          )}
          <button
            onClick={() => setShowReport(true)}
            aria-label="Report this product"
            title="Report this product"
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
            {showMore ? "See less" : "See more"}
          </button>
        )}
      </div>
      )}

      {/* Content */}
      <div className="p-3 pt-0">
        <div className="flex gap-4 flex-col sm:flex-row">
          {/* Images */}
          <div className="w-full sm:w-56 shrink-0">
            <Link href={`/product/${product.product_uid}`}>
              <div className="w-full h-56 sm:h-40 bg-[#eeecea] rounded-lg overflow-hidden relative cursor-pointer">
                {isPreorder && (
                  <span className="absolute top-2 left-2 z-10 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-2xs font-semibold leading-none">
                    Pre-order
                  </span>
                )}
                {images[activeImg] ? (
                  <Image
                    src={images[activeImg]}
                    alt={product.title}
                    fill
                    className="object-cover transition-transform duration-300 hover:scale-105"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-300">
                    <svg
                      width="32"
                      height="32"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                    >
                      <rect x="3" y="3" width="18" height="18" rx="2" />
                      <circle cx="8.5" cy="8.5" r="1.5" />
                      <polyline points="21 15 16 10 5 21" />
                    </svg>
                  </div>
                )}
              </div>
            </Link>

            {images.length > 1 && (
              <div className="grid grid-cols-3 gap-2 mt-2">
                {images.slice(0, 3).map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveImg(i)}
                    className={`relative h-14 border rounded overflow-hidden cursor-pointer transition-all ${
                      activeImg === i ? "border-brand ring-1 ring-brand" : "border-line"
                    }`}
                  >
                    <Image src={img} alt="" fill className="object-cover" />
                    {i === 2 && images.length > 3 && (
                      <div className="absolute inset-0 bg-black/60 flex items-center justify-center text-white text-2xs font-bold">
                        +{images.length - 3}
                      </div>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Details */}
          <div className="flex flex-col flex-1 min-w-0 gap-3">
            <div>
              <Link
                href={`/product/${product.product_uid}`}
                className="text-base font-semibold leading-snug hover:text-brand line-clamp-2"
              >
                {product.title}
              </Link>
              <p className="mt-0.5 flex flex-wrap items-baseline gap-x-2">
                <span className="text-xl font-bold">{taka(discountedPrice)}</span>
                {hasDiscount && originalPrice && (
                  <>
                    <span className="text-sm text-muted line-through">{taka(originalPrice)}</span>
                    <span className="text-sm font-semibold text-emerald-700">
                      {Number(product.discount_percent).toFixed(0)}% off
                    </span>
                  </>
                )}
              </p>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 text-xs text-muted">
                <span className="inline-flex items-center gap-1">
                  <Star size={13} fill={Number(product.avg_rating) ? "#b3504a" : "none"} className="text-brand" />
                  {Number(product.avg_rating) ? Number(product.avg_rating).toFixed(1) : "No reviews"}
                </span>
                {product.category && <span>{product.category}</span>}
              </p>
            </div>

            <Link
              href={`/product/${product.product_uid}`}
              className="mt-auto w-full py-2.5 rounded-lg bg-brand text-white text-center text-sm font-semibold leading-none hover:bg-brand-dark transition-colors"
            >
              View product
            </Link>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="p-3 pt-0 text-2xs text-muted font-medium border-b border-line">
        <p>
          {likeCount} {likeCount === 1 ? "like" : "likes"} · {product.comment_count}{" "}
          {product.comment_count === 1 ? "comment" : "comments"} · {product.sold_count} sold
        </p>
      </div>

      {/* Footer */}
      <footer className="flex justify-around text-muted py-2.5 shrink-0 bg-white">
        <button
          onClick={handleReact}
          className={`flex items-center justify-center p-1.5 hover:text-brand transition-colors cursor-pointer ${
            hasReacted ? "text-brand" : ""
          }`}
          title="Like"
          aria-label="Like"
        >
          <Heart size={20} fill={hasReacted ? "#b3504a" : "none"} />
        </button>
        <button
          onClick={() => {
            setShowComments(!showComments);
          }}
          className={`flex items-center justify-center p-1.5 hover:text-brand transition-colors cursor-pointer ${
            showComments ? "text-brand" : ""
          }`}
          title="Comment"
          aria-label="Comment"
        >
          <Message size={20} />
        </button>
        <button
          onClick={handleShare}
          className="flex items-center justify-center p-1.5 hover:text-brand transition-colors cursor-pointer"
          title="Share"
          aria-label="Share"
        >
          <Share size={20} />
        </button>
        <button
          onClick={handleSave}
          className={`flex items-center justify-center p-1.5 hover:text-brand transition-colors cursor-pointer ${
            isSaved ? "text-brand" : ""
          }`}
          title="Save"
          aria-label="Save"
        >
          <Bookmark size={20} fill={isSaved ? "#b3504a" : "none"} />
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
              <h3 className="text-sm font-bold text-[#1a1a1a]">Report this product</h3>
              <button
                onClick={() => setShowReport(false)}
                className="text-xl text-muted hover:text-gray-600 cursor-pointer outline-none"
              >
                ×
              </button>
            </div>
            <div className="p-5 flex flex-col gap-3">
              <p className="text-xs text-muted">What is wrong with it?</p>
              {["Spam or misleading", "Inappropriate content", "Fake product", "Counterfeit goods", "Other"].map((reason) => (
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
                placeholder="Describe the issue..."
                rows={3}
                className="w-full px-3 py-2 text-xs border border-line rounded focus:border-brand outline-none resize-none bg-white text-[#1a1a1a]"
              />
              <div className="flex gap-2 justify-end mt-2">
                <button
                  onClick={() => setShowReport(false)}
                  className="px-3 py-1.5 text-xs font-semibold text-gray-600 border border-line rounded hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleReport}
                  disabled={!reportText.trim() || reportLoading}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-brand rounded hover:bg-brand-dark transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {reportLoading ? "Sending..." : "Send report"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}
