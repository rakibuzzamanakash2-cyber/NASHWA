"use client";

import type { ComponentProps } from "react";


import { taka } from "@/lib/taka";
import { useState, useEffect } from "react";
import { shareLink, useLang, useT } from "@/i18n/client";
import { categoryName } from "@/i18n/category";
import { dateLocale } from "@/i18n/types";
import Photo from "@/components/Photo";
import ProductPhoto from "@/components/ProductPhoto";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useToastStore } from "@/zustand/toastStore";
import { connectSocket } from "@/lib/socket-client";
import { getDeliveryCharge } from "@/lib/orderRules";
import ProductCommentThread from "../../home/ProductCommentThread";
import ContactSellerWidget from "@/components/ContactSellerWidget";
import Lightbox from "@/components/Lightbox";
import OrderWindow from "@/components/OrderWindow";
import { backOnText, stockState } from "@/lib/shopControls";
import ProductTile from "@/components/ProductTile";
import { Stars } from "../../profile/ItemReview";
import { btnPlain, btnPrimary } from "@/lib/buttons";
import { Bookmark, Heart, Share, Star } from "@mynaui/icons-react";


// One option the customer picks, like Size with S, M, L
interface Variant {
  name: string;
  options: string[];
}

// One fixed detail, like Fabric: Cotton
interface Spec {
  name: string;
  value: string;
}

interface Review {
  review_uid: string;
  username: string;
  profile_photo_url: string | null;
  rating: number;
  review_text: string | null;
  created_at: string;
}

type MoreProduct = Omit<ComponentProps<typeof ProductTile>["product"], "shop_name">;

// The first choice of each option, used as the starting pick
function firstChoices(raw: string | Variant[] | null | undefined): Record<string, string> {
  let list: Variant[] = [];
  try {
    list = (typeof raw === "string" ? JSON.parse(raw) : raw) ?? [];
  } catch {
    return {};
  }
  const picks: Record<string, string> = {};
  if (Array.isArray(list)) {
    for (const variant of list) {
      if (variant?.name && Array.isArray(variant.options) && variant.options.length > 0) picks[variant.name] = variant.options[0];
    }
  }
  return picks;
}

interface ProductDetailsClientProps {
  product: {
    product_uid: string;
    title: string;
    description: string | null;
    price: string;
    original_price: string | null;
    discount_percent: string | null;
    currency: string;
    category: string | null;
    product_type: string;
    inside_delivery_charge: string;
    outside_delivery_charge: string;
    free_on_campus_delivery: boolean;
    sold_count: number;
    avg_rating: string | null;
    shop_uid: string;
    shop_name: string;
    shop_location: string;
    shop_profile_photo_url: string | null;
    shop_university_name: string | null;
    owner_uid: string;
    stock_count?: number | null;
    shop_paused?: boolean;
    shop_pause_note?: string | null;
    shop_paused_until?: string | null;
    // Saved as JSON text or already read, depending on where it comes from
    variants?: string | Variant[] | null;
    product_details?: string | Spec[] | null;
  };
  images: string[];
  currentUserId: string | null;
  currentUserRole: string | null;
  initialIsFollowing: boolean;
}

export default function ProductDetailsClient({
  product,
  images = [],
  currentUserId,
  currentUserRole,
  initialIsFollowing,
}: ProductDetailsClientProps) {
  const router = useRouter();
  const addToast = useToastStore((s) => s.addToast);
  const t = useT();
  const lang = useLang();
  const [activeImg, setActiveImg] = useState(0);
  const [isFollowing, setIsFollowing] = useState(initialIsFollowing);
  const [isSaved, setIsSaved] = useState(false);
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);

  // Likes state
  const [likeCount, setLikeCount] = useState(0);
  const [hasLiked, setHasLiked] = useState(false);
  const [loadingLikes, setLoadingLikes] = useState(true);

  // More products from this shop state
  const [moreProducts, setMoreProducts] = useState<MoreProduct[]>([]);

  // Reviews & ratings state
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(true);

  // Purchase Modal State
  const [isPurchaseModalOpen, setIsPurchaseModalOpen] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [deliveryType, setDeliveryType] = useState<"standard" | "on_campus">("standard");
  // The first choice of each option is picked to start with. The page gets a
  // new component for each product, so this only needs to run once.
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>(() => firstChoices(product.variants));
  const [submittingOrder, setSubmittingOrder] = useState(false);

  // Shipping Fields
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [note, setNote] = useState("");

  const isOwner = currentUserId === product.owner_uid;

  // Parse product variants
  let parsedVariants: Variant[] = [];
  try {
    parsedVariants = (typeof product.variants === "string" ? JSON.parse(product.variants) : product.variants) ?? [];
  } catch (e) {
    console.error("Failed to parse variants:", e);
  }

  const variants = Array.isArray(parsedVariants)
    ? parsedVariants.filter((variant) => variant?.name && Array.isArray(variant.options) && variant.options.length > 0)
    : [];

  // Parse product details (static specifications)
  let parsedProductDetails: Spec[] = [];
  try {
    parsedProductDetails = (typeof product.product_details === "string" ? JSON.parse(product.product_details) : product.product_details) ?? [];
    if (!Array.isArray(parsedProductDetails)) parsedProductDetails = [];
  } catch (e) {
    console.error("Failed to parse product details:", e);
  }

  // Fetch reactions, saves, and more products from this shop
  useEffect(() => {
    let active = true;

    // Reactions
    fetch(`/api/products/${product.product_uid}/reactions`)
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        setLikeCount(d.count ?? 0);
        setHasLiked(!!d.reacted);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingLikes(false);
      });

    // Saves
    if (currentUserId) {
      fetch(`/api/products/${product.product_uid}/save`)
        .then((r) => r.json())
        .then((d) => {
          if (active) setIsSaved(!!d.saved);
        })
        .catch(() => {});
    }

    // More products from shop
    fetch(`/api/shops/${product.shop_uid}`)
      .then((r) => r.json())
      .then((d) => {
        if (active && d.posts) {
          const filtered = (d.posts as MoreProduct[]).filter((p) => p.product_uid !== product.product_uid);
          setMoreProducts(filtered.slice(0, 4));
        }
      })
      .catch(() => {});

    // Reviews list
    fetch(`/api/products/${product.product_uid}/reviews`)
      .then((r) => r.json())
      .then((d) => {
        if (active && d.success && d.reviews) {
          setReviews(d.reviews);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingReviews(false);
      });

    return () => {
      active = false;
    };
  }, [product.product_uid, product.shop_uid, currentUserId]);

  // Fetch user info for pre-filling when modal opens
  useEffect(() => {
    if (!isPurchaseModalOpen || !currentUserId) return;
    fetch("/api/user/update-info")
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.user) {
          const u = d.user;
          setCustomerName((typed) => typed || u.username || "");
          setCustomerEmail((typed) => typed || u.email || "");
          setCustomerPhone((typed) => typed || u.phone || "");
          setDeliveryAddress((typed) => typed || u.address || "");
        }
      })
      .catch((err) => console.error("Error pre-filling shipping details:", err));
  }, [isPurchaseModalOpen, currentUserId]);

  // Socket.io for likes
  useEffect(() => {
    const socket = connectSocket();
    socket.emit("join:product", { productId: product.product_uid });

    const onLike = (data: { productId?: string; count: number; reacted: boolean; userId: string }) => {
      // The same connection can hear about other products seen before
      if (data.productId && data.productId !== product.product_uid) return;
      setLikeCount(data.count);
      if (data.userId === currentUserId) setHasLiked(data.reacted);
    };
    socket.on("product:like", onLike);

    return () => {
      socket.off("product:like", onLike);
    };
  }, [product.product_uid, currentUserId]);

  const handleLike = async () => {
    if (!currentUserId) {
      addToast(t.product.signInLike, "error");
      return;
    }
    const prevCount = likeCount;
    const prevReacted = hasLiked;
    setLikeCount((n) => (hasLiked ? n - 1 : n + 1));
    setHasLiked((v) => !v);

    try {
      const res = await fetch(`/api/products/${product.product_uid}/reactions`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
      });
      if (!res.ok) {
        setLikeCount(prevCount);
        setHasLiked(prevReacted);
      }
    } catch {
      setLikeCount(prevCount);
      setHasLiked(prevReacted);
    }
  };

  const handleSave = async () => {
    if (!currentUserId) {
      addToast(t.product.signInSave, "error");
      return;
    }
    setIsSaved((v) => !v);
    try {
      const res = await fetch(`/api/products/${product.product_uid}/save`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
      });
      if (!res.ok) throw new Error("Save failed");
      addToast(isSaved ? t.card.unsaved : t.card.saved, "success");
      window.dispatchEvent(new Event("saved-posts:updated"));
    } catch {
      setIsSaved((v) => !v);
    }
  };

  const handleShare = () => {
    const url = shareLink(window.location.pathname, lang);
    navigator.clipboard.writeText(url).then(() => {
      addToast(t.card.linkCopied, "success");
    });
  };

  const handleFollow = async () => {
    if (!currentUserId) {
      addToast(t.card.signInFollow, "error");
      return;
    }
    setIsFollowing((v) => !v);
    try {
      const res = await fetch(`/api/shops/${product.shop_uid}/follow`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
      });
      if (!res.ok) throw new Error("Follow failed");
    } catch {
      addToast(t.card.updateFailed, "error");
      setIsFollowing((v) => !v);
    }
  };

  const handleConfirmPurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingOrder) return;

    if (!customerName || !customerPhone || !customerEmail || !deliveryAddress) {
      addToast(t.product.fillDetails, "error");
      return;
    }

    setSubmittingOrder(true);
    try {
      const variantStr = Object.entries(selectedVariants)
        .map(([name, opt]) => `${name}: ${opt}`)
        .join(" / ");

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
        body: JSON.stringify({
          shopUid: product.shop_uid,
          items: [
            {
              productUid: product.product_uid,
              quantity: quantity,
              variant: variantStr || null,
            },
          ],
          customerName,
          customerEmail,
          customerPhone,
          deliveryAddress,
          city: null,
          postalCode: null,
          note: note || null,
          deliveryType,
          paymentMethod: "cod",
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        addToast(t.product.orderPlaced, "success");
        setIsPurchaseModalOpen(false);
        router.push("/profile?tab=orders");
      } else {
        addToast(data.error || t.product.orderFailed, "error");
      }
    } catch {
      addToast(t.common.networkError, "error");
    } finally {
      setSubmittingOrder(false);
    }
  };

  const price = Number(product.price);
  const originalPrice = product.original_price ? Number(product.original_price) : null;
  const discount = Number(product.discount_percent) || 0;
  const rating = Number(product.avg_rating) || 0;
  const charges = { on_campus: getDeliveryCharge(product, "on_campus"), standard: getDeliveryCharge(product, "standard") };
  const specs = [
    ...(product.category ? [{ name: t.product.category, value: categoryName(t, product.category) }] : []),
    ...parsedProductDetails.filter((detail) => detail?.name && detail?.value),
  ];

  const stock = stockState(product.stock_count);
  const cantBuy = product.shop_paused ? t.controls.shopOnBreak : stock === "soldOut" ? t.controls.soldOut : null;

  const buyButton = (look: string) =>
    isOwner ? (
      <Link href="/shop/dashboard?tab=posts" className={`${btnPlain} ${look}`}>{t.product.editInShop}</Link>
    ) : cantBuy ? (
      <button type="button" disabled className={`${btnPlain} ${look}`}>{cantBuy}</button>
    ) : currentUserId ? (
      <button type="button" onClick={() => setIsPurchaseModalOpen(true)} className={`${btnPrimary} ${look}`}>{t.product.buyNow}</button>
    ) : (
      <Link href="/email" className={`${btnPrimary} ${look}`}>{t.product.signInToBuy}</Link>
    );

  const iconAction = "inline-flex items-center gap-1.5 px-3 py-2.5 text-sm font-semibold leading-none cursor-pointer hover:text-brand transition-colors";

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <nav aria-label={t.a11y.breadcrumb} className="flex min-w-0 items-center gap-1.5 text-sm text-muted">
        <Link href="/" className="hover:text-brand">{t.product.breadcrumbHome}</Link>
        {product.category && (
          <>
            <span aria-hidden="true">/</span>
            <Link href={`/category?name=${encodeURIComponent(product.category)}`} className="truncate hover:text-brand">{categoryName(t, product.category)}</Link>
          </>
        )}
      </nav>

      <div className="card grid items-start gap-5 p-3 md:grid-cols-2 md:gap-8 md:p-6">
        {/* Photos */}
        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            disabled={!images[activeImg]}
            aria-label={t.product.viewFull}
            onClick={() => setLightboxSrc(images[activeImg])}
            className="relative block aspect-square w-full overflow-hidden bg-[#eeecea] enabled:cursor-zoom-in"
          >
            <ProductPhoto src={images[activeImg]} alt={product.title} priority sizes="(max-width: 768px) 100vw, 480px" iconSize={48} />
            {product.product_type === "preorder" && (
              <span className="absolute top-3 left-3 rounded-full bg-amber-100 px-3 py-1.5 text-sm font-semibold leading-none text-amber-800">{t.card.preorder}</span>
            )}
          </button>
          {images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto custom-scrollbar">
              {images.map((img, index) => (
                <button
                  key={img}
                  type="button"
                  aria-label={t.product.photo(index + 1)}
                  aria-pressed={activeImg === index}
                  onClick={() => setActiveImg(index)}
                  className={`relative h-16 w-16 shrink-0 overflow-hidden border-2 cursor-pointer ${activeImg === index ? "border-brand" : "border-transparent hover:border-line"}`}
                >
                  <ProductPhoto src={img} alt={t.product.photo(index + 1)} sizes="64px" iconSize={20} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* What it is and what it costs */}
        <div className="flex flex-col gap-5">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold leading-tight wrap-break-word text-balance">{product.title}</h1>
            <p className="mt-1.5 flex flex-wrap items-center gap-x-4 text-sm text-muted">
              <span className="inline-flex items-center gap-1.5">
                <Star size={15} fill={rating ? "currentColor" : "none"} className="text-amber-500" />
                {rating && loadingReviews ? rating.toFixed(1) : rating ? t.product.ratingFrom(rating.toFixed(1), reviews.length) : t.product.noReviewsYet}
              </span>
              {product.sold_count > 0 && <span>{t.controls.soldCount(product.sold_count)}</span>}
            </p>
          </div>

          <p className="flex flex-wrap items-baseline gap-x-3">
            <span className="text-4xl font-bold leading-none">{taka(price)}</span>
            {discount > 0 && originalPrice && (
              <>
                <span className="text-lg text-muted line-through">{taka(originalPrice)}</span>
                <span className="text-base font-semibold text-emerald-700">{t.product.percentOff(discount.toFixed(0))}</span>
              </>
            )}
          </p>

          {variants.map((variant) => (
            <div key={variant.name} className="flex flex-col gap-2">
              <p className="text-sm font-semibold">{variant.name}</p>
              <div className="flex flex-wrap gap-2">
                {variant.options.map((option: string) => {
                  const isSelected = selectedVariants[variant.name] === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setSelectedVariants((prev) => ({ ...prev, [variant.name]: option }))}
                      className={`border px-3.5 py-2 text-sm cursor-pointer ${isSelected ? "border-brand bg-brand/5 font-semibold text-brand" : "border-line hover:border-brand"}`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {(stock === "few" || stock === "soldOut") && (
            <p className={`-mt-2 text-sm font-semibold ${stock === "soldOut" ? "text-red-700" : "text-amber-800"}`}>
              {stock === "soldOut" ? t.controls.soldOutBuyer : t.controls.onlyLeft(product.stock_count as number)}
            </p>
          )}

          {product.shop_paused && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">
              <p className="font-semibold">
                {product.shop_paused_until ? t.controls.buyerBackOn(backOnText(product.shop_paused_until, lang)) : t.controls.buyerOnBreak}
              </p>
              {product.shop_pause_note && <p className="mt-0.5 wrap-break-word">{product.shop_pause_note}</p>}
            </div>
          )}

          <div className="hidden md:block">{buyButton("w-full py-3.5 text-base")}</div>

          <dl className="grid grid-cols-[1fr_auto] gap-y-1 border-t border-line pt-4 text-sm">
            <dt className="text-muted">{t.product.deliveryOnCampus}</dt>
            <dd className="text-right font-semibold">{charges.on_campus ? taka(charges.on_campus) : t.product.free}</dd>
            <dt className="text-muted">{t.product.homeDelivery}</dt>
            <dd className="text-right font-semibold">{charges.standard ? taka(charges.standard) : t.product.free}</dd>
            <dt className="text-muted">{t.product.payment}</dt>
            <dd className="text-right font-semibold">{t.product.cod}</dd>
          </dl>

          <div className="-mx-3 flex flex-wrap border-t border-line pt-2">
            <button type="button" onClick={handleLike} disabled={loadingLikes} aria-pressed={hasLiked} className={iconAction}>
              <Heart size={19} fill={hasLiked ? "currentColor" : "none"} className={hasLiked ? "text-brand" : ""} />
              {t.product.likes(likeCount)}
            </button>
            <button type="button" onClick={handleSave} aria-pressed={isSaved} className={iconAction}>
              <Bookmark size={19} fill={isSaved ? "currentColor" : "none"} className={isSaved ? "text-brand" : ""} />
              {isSaved ? t.card.savedBtn : t.card.saveBtn}
            </button>
            <button type="button" onClick={handleShare} className={iconAction}>
              <Share size={19} /> {t.card.share}
            </button>
          </div>
        </div>
      </div>

      <div className="grid items-start gap-4 md:gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="flex min-w-0 flex-col gap-4 md:gap-6">
          {(product.description || specs.length > 0) && (
            <section className="card flex flex-col gap-4 p-4 md:p-6">
              <h2 className="text-lg font-bold leading-tight">{t.product.about}</h2>
              {product.description && <p className="max-w-prose whitespace-pre-wrap text-sm wrap-break-word">{product.description}</p>}
              {specs.length > 0 && (
                <dl className="grid grid-cols-[auto_1fr] gap-x-8 gap-y-1.5 text-sm">
                  {specs.map((spec, index) => (
                    <div key={index} className="contents">
                      <dt className="text-muted">{spec.name}</dt>
                      <dd className="wrap-break-word">{spec.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </section>
          )}

          <section className="card flex flex-col gap-4 p-4 md:p-6">
            <h2 className="text-lg font-bold leading-tight">{t.product.reviews}</h2>
            {loadingReviews ? (
              <div className="skeleton h-16" />
            ) : reviews.length === 0 ? (
              <p className="text-sm text-muted">{t.product.noReviewsText}</p>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-x-8 gap-y-3 border-b border-line pb-4">
                  <div>
                    <p className="text-4xl font-bold leading-none">{rating.toFixed(1)}</p>
                    <div className="mt-1.5"><Stars rating={Math.round(rating)} /></div>
                  </div>
                  <div className="flex min-w-48 max-w-sm flex-1 flex-col gap-1">
                    {[5, 4, 3, 2, 1].map((star) => {
                      const count = reviews.filter((review) => Math.round(Number(review.rating)) === star).length;
                      return (
                        <div key={star} className="flex items-center gap-2.5 text-xs leading-tight">
                          <span className="w-3 text-right">{star}</span>
                          <span className="h-2 flex-1 overflow-hidden rounded-full bg-page">
                            <span className="block h-full rounded-full bg-amber-400" style={{ width: `${(count / reviews.length) * 100}%` }} />
                          </span>
                          <span className="w-5 text-muted">{count}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
                <ul className="flex flex-col gap-4">
                  {reviews.map((review) => (
                    <li key={review.review_uid} className="flex gap-3 text-sm">
                      <span className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand/10 font-bold text-brand">
                        <Photo src={review.profile_photo_url} alt="" fill sizes="36px" className="object-cover" fallback={review.username?.[0]?.toUpperCase()} />
                      </span>
                      <div className="min-w-0">
                        <p className="font-semibold leading-tight">{review.username}</p>
                        <p className="flex items-center gap-2 text-xs text-muted">
                          <Stars rating={review.rating} />
                          {new Date(review.created_at).toLocaleDateString(dateLocale(lang), { day: "numeric", month: "short", year: "numeric" })}
                        </p>
                        {review.review_text && <p className="mt-1 whitespace-pre-wrap wrap-break-word">{review.review_text}</p>}
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>

          <section className="card flex flex-col gap-4 p-4 md:p-6">
            <h2 className="text-lg font-bold leading-tight">{t.product.questions}</h2>
            <ProductCommentThread
              productUid={product.product_uid}
              shopUid={product.shop_uid}
              currentUserId={currentUserId}
              currentUserRole={currentUserRole}
              shopOwnerUid={product.owner_uid}
            />
          </section>
        </div>

        <section className="card order-first flex flex-col gap-4 p-4 lg:order-none md:p-5">
          <Link href={`/shop/${product.shop_uid}`} className="group flex items-center gap-3">
            <span className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand/10 text-xl font-bold text-brand">
              <Photo src={product.shop_profile_photo_url} alt="" fill sizes="56px" className="object-cover" fallback={product.shop_name[0]?.toUpperCase()} />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-base font-bold leading-tight group-hover:text-brand">{product.shop_name}</span>
              <span className="block truncate text-sm text-muted">{product.shop_university_name || product.shop_location}</span>
            </span>
          </Link>
          {!isOwner && (
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={handleFollow} aria-pressed={isFollowing} className={btnPlain}>{isFollowing ? t.card.following : t.card.follow}</button>
              <ContactSellerWidget
                shopUid={product.shop_uid}
                shopName={product.shop_name}
                shopOwnerUid={product.owner_uid}
                shopAvatar={product.shop_profile_photo_url}
                currentUser={currentUserId ? { uid: currentUserId, username: "" } : null}
              />
            </div>
          )}
        </section>
      </div>

      {moreProducts.length > 0 && (
        <section className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-lg font-bold leading-tight">{t.product.moreFrom(product.shop_name)}</h2>
            <Link href={`/shop/${product.shop_uid}`} className="shrink-0 text-sm text-brand hover:underline">{t.panel.seeAll}</Link>
          </div>
          <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4 md:gap-4">
            {moreProducts.map((item) => <ProductTile key={item.product_uid} product={{ ...item, shop_name: product.shop_name }} />)}
          </div>
        </section>
      )}

      {/* Phones: price and buy button stay in reach while scrolling */}
      <div className="sticky bottom-0 z-20 -mx-1 flex items-center justify-between gap-4 rounded-t-2xl border border-line bg-white px-4 py-3 md:hidden">
        <span className="text-xl font-bold leading-none">{taka(price)}</span>
        {buyButton("flex-1 max-w-56 py-3")}
      </div>

      {isPurchaseModalOpen && (
        <OrderWindow
          title={product.title}
          shopName={product.shop_name}
          image={images[0]}
          options={Object.entries(selectedVariants).map(([name, option]) => `${name}: ${option}`).join(", ")}
          unitPrice={price}
          quantity={quantity}
          onQuantity={setQuantity}
          delivery={deliveryType}
          onDelivery={setDeliveryType}
          charges={charges}
          details={{ name: customerName, phone: customerPhone, email: customerEmail, address: deliveryAddress, note }}
          onDetails={(change) => {
            if (change.name !== undefined) setCustomerName(change.name);
            if (change.phone !== undefined) setCustomerPhone(change.phone);
            if (change.email !== undefined) setCustomerEmail(change.email);
            if (change.address !== undefined) setDeliveryAddress(change.address);
            if (change.note !== undefined) setNote(change.note);
          }}
          sending={submittingOrder}
          onSubmit={handleConfirmPurchase}
          onClose={() => setIsPurchaseModalOpen(false)}
        />
      )}

      {lightboxSrc && <Lightbox src={lightboxSrc} alt={product.title} onClose={() => setLightboxSrc(null)} />}
    </div>
  );
}
