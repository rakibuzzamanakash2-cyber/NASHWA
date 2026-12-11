"use client";


import Link from "next/link";
import { taka } from "@/lib/taka";
import { PlainPhoto } from "@/components/Photo";
import EventCoverFallback from "@/components/EventCoverFallback";
import { useState, useTransition, useEffect, useRef, useCallback, ChangeEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useToastStore } from "@/zustand/toastStore";
import { useAuthStore } from "@/zustand/authStore";
import { updateShopBio, updateShopInfo } from "./actions";
import ImageCropModal from "@/components/ImageCropModal";
import { uploadImageToCloudinary } from "@/lib/cloudinary-upload";
import ProductForm from "./ProductForm";
import Field, { FIELD } from "@/components/Field";
import Modal from "@/components/Modal";
import PhotoWindow from "@/components/PhotoWindow";
import AddEventModal from "./AddEventModal";
import EventCountdown from "@/components/EventCountdown";
import Conversation from "@/components/chat/Conversation";
import ThreadRow, { ChatAvatar } from "@/components/chat/ThreadRow";
import JoinUniversityModal from "./JoinUniversityModal";
import PayFeeModal from "./PayFeeModal";
import FeeDetailsModal from "./FeeDetailsModal";
import { BottomMenu, DashboardTab, SideMenu, TABS, TabHeader } from "./DashboardMenu";
import OverviewTab from "./OverviewTab";
import SalesTab from "./SalesTab";
import OrdersTab from "./OrdersTab";
import ProductsTab from "./ProductsTab";
import SettingsTab from "./SettingsTab";
import CustomersTab from "./CustomersTab";
import ShopPauseCard, { PausedBanner } from "./ShopPauseCard";
import { stockState } from "@/lib/shopControls";
import NotificationList, { type NotificationItem } from "@/components/NotificationList";
import { connectSocket } from "@/lib/socket-client";
import { EmptyState } from "@/components/PageShell";
import { useNotificationStore } from "@/zustand/notificationStore";
import { btnDanger, btnPlain, btnPrimary } from "@/lib/buttons";
import OrderFormCreator from "./OrderFormCreator";
import { ArrowLeft, PlusCircle, ListCheck, ChatMessages } from "@mynaui/icons-react";
import { useT } from "@/i18n/client";

interface DashboardClientProps {
  shop: {
    shop_uid: string;
    shop_name: string;
    shop_email: string;
    shop_phone: string;
    shop_location: string;
    shop_description: string;
    shop_bio: string | null;
    cover_photo_url?: string | null;
    university_name?: string | null;
    university_status?: string | null;
    profile_photo_url?: string | null;
    platform_debt?: string | number | null;
    is_blocked?: boolean | null;
    total_revenue?: string | number | null;
    instagram_url?: string | null;
    facebook_url?: string | null;
    is_paused?: boolean | null;
    pause_note?: string | null;
    paused_until?: string | null;
    paused_now?: boolean | null;
    fee_rate?: number | null;
  };
  user: {
    uid: string;
    username: string;
  };
  products: Array<{
    product_uid: string;
    title: string;
    description: string | null;
    price: string;
    currency: string;
    image_url: string | null;
    inside_delivery_charge?: string | number | null;
    outside_delivery_charge?: string | number | null;
    free_on_campus_delivery?: boolean;
    reaction_count?: number;
    comment_count?: number;
    original_price?: string | number | null;
    discount_percent?: string | number | null;
    category?: string | null;
    product_type?: string;
    status?: string;
    variants?: unknown;
    image_urls?: string[];
    stock_count?: number | null;
  }>;
  recentOrders: Array<{
    order_uid: string;
    buyer_uid?: string | null;
    customer_name: string;
    customer_email: string;
    customer_phone: string;
    note: string | null;
    delivery_address: string;
    city: string | null;
    postal_code: string | null;
    delivery_type: string;
    payment_method: string;
    subtotal: string;
    delivery_charge: string;
    total_amount: string;
    currency: string;
    status: string;
    created_at: string;
    items: Array<{
      id: number;
      product_uid: string;
      product_title: string;
      variant: string | null;
      unit_price: string;
      quantity: number;
      line_total: string;
    }>;
  }>;
  paymentInfo?: string | null;
}

interface ChatThread {
  customer_uid: string;
  customer_name: string;
  customer_avatar: string | null;
  last_message: string;
  last_message_time: string;
  unread_count?: number;
}

interface CampusEvent {
  event_uid: string;
  shop_uid: string;
  title: string;
  description: string | null;
  image_url: string | null;
  host_name: string;
  venue: string;
  ends_at: string;
  product_count?: number;
  waiting_count?: number;
  interested_count?: number;
}

export default function DashboardClient({ shop, user, products = [], recentOrders = [], paymentInfo = null }: DashboardClientProps) {
  const t = useT();
  const router = useRouter();
  const addToast = useToastStore((s) => s.addToast);
  const { setActiveShop } = useAuthStore();
  const [isPending, startTransition] = useTransition();
  const shopUnreadCount = useNotificationStore((store) => store.shopUnreadCount);
  const [isPayFeeOpen, setIsPayFeeOpen] = useState(false);
  const [isFeeDetailsOpen, setIsFeeDetailsOpen] = useState(false);
  // Only products customers can buy now go in a chat order form
  const liveProducts = products.filter((p) => p.status === "active" && stockState(p.stock_count) !== "soldOut");

  // Image Upload / Cropping / Lightbox States
  const [cropImageSrc, setCropImageSrc] = useState<string | null>(null);
  const [cropType, setCropType] = useState<"cover" | "profile" | null>(null);
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);
  const [lightboxType, setLightboxType] = useState<"cover" | "profile" | null>(null);
  const [isCoverUploading, setIsCoverUploading] = useState(false);
  const [isProfileUploading, setIsProfileUploading] = useState(false);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const profileInputRef = useRef<HTMLInputElement>(null);

  const handleRemovePhoto = async (type: "cover" | "profile") => {
    if (!confirm(t.dash.removeShopPhotoQ(type))) return;
    setLightboxSrc(null);
    setLightboxType(null);

    const apiPath = type === "profile" ? "/shop/api/update-profile" : "/shop/api/update-cover";
    try {
      const res = await fetch(apiPath, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
        body: JSON.stringify({ shopUid: shop.shop_uid }),
      });
      if (res.ok) {
        addToast(t.dash.shopPhotoRemoved(type), "success");
        router.refresh();
      } else {
        const d = await res.json();
        addToast(d.message || t.dash.failedToRemovePhoto, "error");
      }
    } catch {
      addToast(t.dash.networkError, "error");
    }
  };

  const handlePhotoSelected = (e: ChangeEvent<HTMLInputElement>, type: "cover" | "profile") => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.addEventListener("load", () => {
        setCropImageSrc(reader.result as string);
        setCropType(type);
      });
      reader.readAsDataURL(file);
    }
  };

  const handleCropComplete = async (croppedBlob: Blob) => {
    setCropImageSrc(null);
    const type = cropType;
    setCropType(null);


    if (type === "cover") {
      setIsCoverUploading(true);
      try {
        const url = await uploadImageToCloudinary(croppedBlob, "nashwa_shop_covers");
        const res = await fetch("/shop/api/update-cover", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "XMLHttpRequest",
          },
          body: JSON.stringify({ imageUrl: url, shopUid: shop.shop_uid }),
        });
        if (res.ok) {
          addToast(t.dash.coverPhotoUpdatedSuccessfully, "success");
          router.refresh();
        } else {
          const d = await res.json();
          addToast(d.message || t.dash.failedToSaveCover, "error");
        }
      } catch (err) {
        addToast((err instanceof Error && err.message) || t.dash.failedToUploadCover, "error");
      } finally {
        setIsCoverUploading(false);
        if (coverInputRef.current) coverInputRef.current.value = "";
      }
    } else if (type === "profile") {
      setIsProfileUploading(true);
      try {
        const url = await uploadImageToCloudinary(croppedBlob, "nashwa_shop_profiles");
        const res = await fetch("/shop/api/update-profile", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "XMLHttpRequest",
          },
          body: JSON.stringify({ imageUrl: url, shopUid: shop.shop_uid }),
        });
        if (res.ok) {
          addToast(t.dash.profilePhotoUpdatedSuccessfully, "success");
          router.refresh();
        } else {
          const d = await res.json();
          addToast(d.message || t.dash.failedToSaveProfile, "error");
        }
      } catch (err) {
        addToast((err instanceof Error && err.message) || t.dash.failedToUploadProfile, "error");
      } finally {
        setIsProfileUploading(false);
        if (profileInputRef.current) profileInputRef.current.value = "";
      }
    }
  };

  // Tab State
  // The open tab is kept in the address, so a refresh stays on the same tab
  const tabParam = useSearchParams().get("tab");
  const activeTab: DashboardTab = TABS.find((tab) => tab === tabParam) ?? "overview";
  const scrollRef = useRef<HTMLDivElement>(null);
  const setActiveTab = (tab: DashboardTab) => {
    window.history.pushState(null, "", `/shop/dashboard?tab=${tab}`);
    scrollRef.current?.scrollTo({ top: 0 });
  };

  const [ordersList, setOrdersList] = useState(recentOrders);

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loadingNotifications, setLoadingNotifications] = useState(false);

  const fetchShopNotifications = useCallback(async () => {
    setLoadingNotifications(true);
    try {
      const res = await fetch(`/api/notifications?shopUid=${encodeURIComponent(shop.shop_uid)}`);
      const data = await res.json();
      if (res.ok) {
        setNotifications(data.notifications || []);
      }
    } catch (err) {
      console.error("Error fetching shop notifications:", err);
    } finally {
      setLoadingNotifications(false);
    }
  }, [shop.shop_uid]);

  const markShopNotificationsRead = useCallback(async () => {
    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
        body: JSON.stringify({ shopUid: shop.shop_uid }),
      });
    } catch (err) {
      console.error("Error marking shop notifications as read:", err);
    }
  }, [shop.shop_uid]);

  useEffect(() => {
    if (activeTab === "notifications") {
      // Shows "loading" while the list is fetched
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchShopNotifications();
      markShopNotificationsRead();
      window.dispatchEvent(new Event("shop-notifications:read"));
    }
  }, [activeTab, fetchShopNotifications, markShopNotificationsRead]);

  useEffect(() => {
    const handleOpenNotifications = () => setActiveTab("notifications");
    const handleOpenSettings = () => setActiveTab("settings");
    const handleOpenOrders = () => setActiveTab("orders");
    const handleOpenPosts = () => setActiveTab("overview");

    window.addEventListener("shop-notifications:open", handleOpenNotifications);
    window.addEventListener("shop-settings:open", handleOpenSettings);
    window.addEventListener("shop-orders:open", handleOpenOrders);
    window.addEventListener("shop-posts:open", handleOpenPosts);

    return () => {
      window.removeEventListener("shop-notifications:open", handleOpenNotifications);
      window.removeEventListener("shop-settings:open", handleOpenSettings);
      window.removeEventListener("shop-orders:open", handleOpenOrders);
      window.removeEventListener("shop-posts:open", handleOpenPosts);
    };
  }, []);

  // When the page sends fresh orders, show them
  const [lastRecentOrders, setLastRecentOrders] = useState(recentOrders);
  if (recentOrders !== lastRecentOrders) {
    setLastRecentOrders(recentOrders);
    setOrdersList(recentOrders);
  }

  const handleUpdateOrderStatus = async (orderUid: string, newStatus: "confirmed" | "completed" | "cancelled") => {
    const question = {
      confirmed: t.dash.confirmThisOrderCustomer,
      completed: t.dash.markThisOrderAs,
      cancelled: t.dash.cancelThisOrderYou,
    }[newStatus];
    if (!confirm(question)) return;

    try {
      const res = await fetch(`/api/orders/${orderUid}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
        body: JSON.stringify({ status: newStatus }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        addToast(newStatus === "completed" ? t.dash.orderMarkedAsDelivered : t.dash.orderStatusChanged(newStatus), "success");
        setOrdersList((prev) =>
          prev.map((order) =>
            order.order_uid === orderUid ? { ...order, status: newStatus } : order
          )
        );
        router.refresh();
      } else {
        addToast(data.error || t.dash.failedToUpdateOrder, "error");
      }
    } catch {
      addToast(t.dash.networkErrorFailedTo, "error");
    }
  };

  // Profile / settings state
  const [isEditingBio, setIsEditingBio] = useState(false);
  const [bioText, setBioText] = useState(shop.shop_bio || "");

  const [isEditingInfo, setIsEditingInfo] = useState(false);
  const [infoEmail, setInfoEmail] = useState(shop.shop_email);
  const [infoPhone, setInfoPhone] = useState(shop.shop_phone);
  const [infoLocation, setInfoLocation] = useState(shop.shop_location);
  const [infoInstagram, setInfoInstagram] = useState(shop.instagram_url || "");
  const [infoFacebook, setInfoFacebook] = useState(shop.facebook_url || "");

  const [isAddProductOpen, setIsAddProductOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<DashboardClientProps["products"][number] | null>(null);
  const [isAddEventOpen, setIsAddEventOpen] = useState(false);
  const [showAssignUniversity, setShowAssignUniversity] = useState(false);

  // Feasts & Events state
  const [myEvents, setMyEvents] = useState<CampusEvent[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(false);

  // Chat Messages state
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [loadingThreads, setLoadingThreads] = useState(false);
  const [activeThreadUid, setActiveThreadUid] = useState<string | null>(null);

  const [isOrderFormOpen, setIsOrderFormOpen] = useState(false);

  const fetchEvents = useCallback(async () => {
    setLoadingEvents(true);
    try {
      const res = await fetch(`/api/events?shopUid=${encodeURIComponent(shop.shop_uid)}`);
      const data = await res.json();
      if (res.ok && data.success) setMyEvents(data.events || []);
    } catch (err) {
      console.error("Error fetching events:", err);
    } finally {
      setLoadingEvents(false);
    }
  }, [shop.shop_uid]);

  useEffect(() => {
    // Shows "loading" while the events are fetched
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (activeTab === "events") fetchEvents();
  }, [activeTab, fetchEvents]);

  const fetchThreads = useCallback(async (showLoading = true) => {
    if (showLoading) setLoadingThreads(true);
    try {
      const res = await fetch(`/api/chat?listThreads=true&shopUid=${encodeURIComponent(shop.shop_uid)}`);
      const data = await res.json();
      if (res.ok && data.success) {
        setThreads(data.threads || []);
      }
    } catch (err) {
      console.error("Error fetching chat threads:", err);
    } finally {
      if (showLoading) setLoadingThreads(false);
    }
  }, [shop.shop_uid]);

  // Loaded on every tab, because the menu shows how many messages are unread
  useEffect(() => {
    // Shows "loading" while the conversations are fetched
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchThreads(true);
  }, [fetchThreads]);

  // Listen to global socket notifications to re-fetch threads in real-time
  useEffect(() => {
    const socket = connectSocket();

    const handleNewNotification = (data: { title?: string }) => {
      if (data && data.title && data.title.startsWith("New message from")) {
        fetchThreads(false);
      } else {
        // A new or cancelled order
        router.refresh();
      }
    };

    socket.on("notification:new", handleNewNotification);

    return () => {
      socket.off("notification:new", handleNewNotification);
    };
  }, [fetchThreads, router]);

  const handleSwitchToCustomer = () => {
    startTransition(async () => {
      try {
        const response = await fetch("/api/switch-shop", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "XMLHttpRequest",
          },
          body: JSON.stringify({ activeShopUid: null }),
        });
        const result = await response.json();

        if (response.ok) {
          addToast(t.dash.switchedToCustomerMode, "success");
          setActiveShop(null);
          router.replace(result.redirect || "/profile");
        } else {
          addToast(result.redirect || t.dash.failedToSwitchMode, "error");
        }
      } catch {
        addToast(t.dash.networkErrorPleaseTry, "error");
      }
    });
  };

  const handleSaveBio = async () => {
    const res = await updateShopBio(shop.shop_uid, bioText);
    if (res.success) {
      addToast(t.dash.saved, "success");
      setIsEditingBio(false);
    } else {
      addToast(res.error || t.dash.failedToUpdateBio, "error");
    }
  };

  const handleDeleteEvent = async (eventUid: string) => {
    if (!confirm(t.dash.deleteThisEventProducts)) return;
    try {
      const res = await fetch(`/api/events?eventUid=${encodeURIComponent(eventUid)}`, {
        method: "DELETE",
        headers: { "X-Requested-With": "XMLHttpRequest" }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        addToast(t.dash.eventDeleted, "success");
        setMyEvents((prev) => prev.filter((e) => e.event_uid !== eventUid));
      } else {
        addToast(data.message || t.dash.failedToDeleteEvent, "error");
      }
    } catch {
      addToast(t.dash.networkError, "error");
    }
  };

  const cancelInfo = () => {
    setInfoEmail(shop.shop_email);
    setInfoPhone(shop.shop_phone);
    setInfoLocation(shop.shop_location);
    setInfoInstagram(shop.instagram_url || "");
    setInfoFacebook(shop.facebook_url || "");
    setIsEditingInfo(false);
  };

  const handleSaveInfo = async (e: React.FormEvent) => {
     e.preventDefault();
     const res = await updateShopInfo(shop.shop_uid, {
       email: infoEmail,
       phone: infoPhone,
       location: infoLocation,
       instagram_url: infoInstagram,
       facebook_url: infoFacebook,
     });
     if (res.success) {
       addToast(t.dash.saved, "success");
       setIsEditingInfo(false);
     } else {
       addToast(res.error || t.dash.failedToUpdateInformation, "error");
     }
  };

  const handleDeleteProduct = async (productUid: string) => {
    if (!confirm(t.dash.deleteThisProductYou)) return;
    try {
      const res = await fetch(`/api/products/${productUid}`, {
        method: "DELETE",
        headers: { "X-Requested-With": "XMLHttpRequest" }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        addToast(t.dash.productDeleted, "success");
        router.refresh();
      } else {
        addToast(data.error || t.dash.failedToDeleteProduct, "error");
      }
    } catch {
      addToast(t.dash.networkErrorFailedTo2, "error");
    }
  };

  const activeThread = threads.find((thread) => thread.customer_uid === activeThreadUid);
  const unreadMessages = threads.reduce(
    (sum, thread) => sum + (activeTab === "messages" && thread.customer_uid === activeThreadUid ? 0 : thread.unread_count || 0),
    0,
  );
  const counts = {
    orders: ordersList.filter((order) => order.status === "pending").length,
    messages: unreadMessages,
    notifications: shopUnreadCount,
  };

  return (
    <>
    <div className="flex-1 min-w-0 flex flex-col">
      <input ref={coverInputRef} type="file" accept="image/*" onChange={(e) => handlePhotoSelected(e, "cover")} className="hidden" />
      <input ref={profileInputRef} type="file" accept="image/*" onChange={(e) => handlePhotoSelected(e, "profile")} className="hidden" />

      <div className="flex-1 min-h-0 flex">
        <SideMenu
          activeTab={activeTab}
          onOpen={setActiveTab}
          counts={counts}
          shopUid={shop.shop_uid}
          onSwitch={handleSwitchToCustomer}
          isSwitching={isPending}
        />

        <div ref={scrollRef} className={`flex-1 min-w-0 custom-scrollbar ${activeTab === "messages" ? "flex overflow-hidden" : "overflow-y-auto"}`}>
          <div className={`mx-auto w-full max-w-6xl flex flex-col gap-4 ${activeTab === "messages" ? "min-h-0 md:p-5" : "px-3 py-4 md:px-6 md:py-6"}`}>
          {shop.is_blocked && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-4 flex flex-wrap items-center justify-between gap-3 text-sm text-red-900">
              <div>
                <p className="font-bold">{t.dash.customersCanTSee}</p>
                <p>{t.dash.payFeeToOpen(taka(shop.platform_debt))}</p>
              </div>
              <button type="button" onClick={() => setIsPayFeeOpen(true)} className={btnPrimary}>{t.dash.payFee}</button>
            </div>
          )}

          {activeTab !== "messages" && <PausedBanner shop={shop} />}

          {activeTab === "overview" && (
            <OverviewTab
              shopName={shop.shop_name}
              orders={ordersList}
              revenue={Number(shop.total_revenue || 0)}
              debt={Number(shop.platform_debt || 0)}
              feeRate={Number(shop.fee_rate ?? 5)}
              onFeeDetails={() => setIsFeeDetailsOpen(true)}
              unreadMessages={unreadMessages}
              stock={{
                soldOut: products.filter((p) => p.status === "active" && stockState(p.stock_count) === "soldOut").length,
                few: products.filter((p) => p.status === "active" && stockState(p.stock_count) === "few").length,
                hidden: products.filter((p) => p.status === "hidden").length,
              }}
              setup={[
                { label: t.dash.addProfilePhoto, done: !!shop.profile_photo_url, tab: "settings" },
                { label: t.dash.addCoverPhoto, done: !!shop.cover_photo_url, tab: "settings" },
                { label: t.dash.writeAboutYourShop, done: !!shop.shop_bio, tab: "settings" },
                { label: t.dash.joinYourUniversity, done: !!shop.university_name && shop.university_status !== "rejected", tab: "settings" },
                { label: t.dash.addYourFirstProduct, done: products.length > 0, tab: "posts" },
              ]}
              onOpen={setActiveTab}
              onAddProduct={() => setIsAddProductOpen(true)}
              onPayFee={() => setIsPayFeeOpen(true)}
              onUpdateOrder={handleUpdateOrderStatus}
            />
          )}

          {activeTab === "sales" && <SalesTab shopUid={shop.shop_uid} />}

          {activeTab === "customers" && (
            <CustomersTab
              canMessage={(buyerUid) => threads.some((thread) => thread.customer_uid === buyerUid)}
              onMessage={(buyerUid) => {
                setActiveThreadUid(buyerUid);
                setActiveTab("messages");
              }}
            />
          )}

          {activeTab === "orders" && (
            <OrdersTab
              orders={ordersList}
              onUpdate={handleUpdateOrderStatus}
              canMessage={(buyerUid) => threads.some((thread) => thread.customer_uid === buyerUid)}
              onMessage={(buyerUid) => {
                setActiveThreadUid(buyerUid);
                setActiveTab("messages");
              }}
            />
          )}

          {activeTab === "posts" && (
            <ProductsTab
              products={products}
              shopUid={shop.shop_uid}
              userUid={user.uid}
              onAdd={() => setIsAddProductOpen(true)}
              onEdit={setEditingProduct}
              onDelete={handleDeleteProduct}
            />
          )}

          {activeTab === "events" && (
            <>
              <TabHeader title={t.dash.events} text={t.dash.hostFeastFoodStall}>
                <button type="button" onClick={() => setIsAddEventOpen(true)} className={btnPrimary}>
                  <PlusCircle size={18} /> {t.dash.addEvent}
                </button>
              </TabHeader>
              {loadingEvents ? (
                <div className="skeleton h-56" />
              ) : myEvents.length === 0 ? (
                <EmptyState title={t.dash.youHaveNoEvents} text={t.dash.giveItNamePlace} />
              ) : (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {myEvents.map((event) => (
                    <article key={event.event_uid} className="card flex flex-col overflow-hidden">
                      <div className="cover-plain relative h-36">
                        <PlainPhoto src={event.image_url} alt="" className="absolute inset-0 h-full w-full object-cover" fallback={<EventCoverFallback />} />
                      </div>
                      <div className="flex flex-1 flex-col gap-3 p-4">
                        <div>
                          <Link href={`/feasts-events/${event.event_uid}`} target="_blank" className="text-lg font-bold leading-tight hover:text-brand">{event.title}</Link>
                          <p className="text-sm text-muted">{[event.venue, event.host_name].filter(Boolean).join(", ")}</p>
                        </div>
                        <p className="flex flex-wrap gap-x-4 text-xs text-muted">
                          <span>{t.events.items(event.product_count ?? 0)}</span>
                          {!!event.waiting_count && <span className="font-semibold text-amber-800">{t.events.waitingItems(event.waiting_count)}</span>}
                          <span>{t.events.going(event.interested_count ?? 0)}</span>
                        </p>
                        {event.description && <p className="line-clamp-2 text-sm">{event.description}</p>}
                        <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
                          <EventCountdown endsAt={event.ends_at} />
                          <button type="button" onClick={() => handleDeleteEvent(event.event_uid)} className={btnDanger}>{t.dash.deleteEvent}</button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </>
          )}

          {/* TAB 3: CUSTOMER MESSAGES (DUAL PANE CHAT WINDOW) */}
          {activeTab === "messages" && (
            <div className="flex-1 min-h-0 flex overflow-hidden bg-white md:rounded-2xl md:border md:border-line">
              <aside className={`${activeThread ? "hidden md:flex" : "flex"} w-full shrink-0 flex-col border-line md:w-64 md:border-r xl:w-80`}>
                <h1 className="border-b border-line px-4 py-3.5 text-xl font-bold leading-tight">{t.dash.messages}</h1>
                <div className="flex-1 overflow-y-auto custom-scrollbar">
                  {loadingThreads ? (
                    <div className="flex flex-col gap-3 p-4">
                      {[1, 2, 3].map((i) => <div key={i} className="skeleton h-12" />)}
                    </div>
                  ) : threads.length === 0 ? (
                    <p className="px-6 py-10 text-center text-sm text-muted">{t.dash.noMessagesYetCustomers}</p>
                  ) : (
                    threads.map((thread) => (
                      <ThreadRow
                        key={thread.customer_uid}
                        name={thread.customer_name}
                        avatar={thread.customer_avatar}
                        text={thread.last_message}
                        time={thread.last_message_time}
                        unread={thread.customer_uid === activeThreadUid ? 0 : thread.unread_count}
                        isActive={thread.customer_uid === activeThreadUid}
                        onClick={() => {
                          setActiveThreadUid(thread.customer_uid);
                          setThreads((prev) => prev.map((item) => (item.customer_uid === thread.customer_uid ? { ...item, unread_count: 0 } : item)));
                        }}
                      />
                    ))
                  )}
                </div>
              </aside>

              <section className={`${activeThread ? "flex" : "hidden md:flex"} min-w-0 flex-1 flex-col`}>
                {activeThread ? (
                  <>
                    <header className="flex shrink-0 items-center gap-3 border-b border-line px-3 py-2.5 md:px-5">
                      <button type="button" onClick={() => setActiveThreadUid(null)} aria-label={t.dash.backToConversations} className="-ml-1 p-2 cursor-pointer md:hidden">
                        <ArrowLeft size={22} />
                      </button>
                      <ChatAvatar name={activeThread.customer_name} url={activeThread.customer_avatar} size="h-10 w-10 text-base" />
                      <h2 className="truncate text-base font-bold leading-tight">{activeThread.customer_name}</h2>
                    </header>
                    <Conversation
                      key={activeThread.customer_uid}
                      shopUid={shop.shop_uid}
                      customerUid={activeThread.customer_uid}
                      asShop
                      emptyText={t.dash.noMessagesYet}
                      onSent={() => fetchThreads(false)}
                      action={
                        <button
                          type="button"
                          onClick={() => setIsOrderFormOpen(true)}
                          disabled={liveProducts.length === 0}
                          title={liveProducts.length === 0 ? t.dash.addProductFirst : t.dash.sendOrderForm}
                          className="flex h-11 shrink-0 items-center gap-1.5 border border-brand px-3 text-sm font-semibold text-brand cursor-pointer hover:bg-brand hover:text-white disabled:opacity-40"
                        >
                          <ListCheck size={19} />
                          <span className="sr-only sm:not-sr-only">{t.dash.orderForm}</span>
                        </button>
                      }
                    />
                  </>
                ) : (
                  <div className="m-auto flex flex-col items-center gap-2 p-8 text-center text-sm text-muted">
                    <ChatMessages size={36} stroke={1.25} className="text-brand" />
                    <p>{t.dash.chooseCustomerToRead}</p>
                  </div>
                )}
              </section>
            </div>
          )}

          {activeTab === "notifications" && (
            <>
              <TabHeader title={t.dash.notifications} text={t.dash.newOrdersFollowersAnd} />
              {loadingNotifications ? (
                <div className="skeleton h-40" />
              ) : notifications.length === 0 ? (
                <EmptyState title={t.dash.noNotificationsYet} text={t.dash.newOrdersAndFollowers} />
              ) : (
                <NotificationList
                  items={notifications}
                  onOpen={(item) => {
                    if (item.type.startsWith("order")) setActiveTab("orders");
                    else if (item.link && item.link !== "/shop/dashboard") router.push(item.link);
                    else setActiveTab("overview");
                  }}
                />
              )}
            </>
          )}

          {activeTab === "settings" && (
            <SettingsTab
              shop={shop}
              uploading={isCoverUploading ? "cover" : isProfileUploading ? "profile" : null}
              onChoosePhoto={(type) => (type === "cover" ? coverInputRef : profileInputRef).current?.click()}
              onViewPhoto={(type) => {
                setLightboxSrc((type === "cover" ? shop.cover_photo_url : shop.profile_photo_url) || null);
                setLightboxType(type);
              }}
              bio={bioText}
              isEditingBio={isEditingBio}
              onBioChange={setBioText}
              onEditBio={() => setIsEditingBio(true)}
              onCancelBio={() => {
                setBioText(shop.shop_bio || "");
                setIsEditingBio(false);
              }}
              onSaveBio={handleSaveBio}
              onEditInfo={() => setIsEditingInfo(true)}
              onJoinUniversity={() => setShowAssignUniversity(true)}
              onSwitch={handleSwitchToCustomer}
            />
          )}
          {activeTab === "settings" && <ShopPauseCard shop={shop} />}
          </div>
        </div>
      </div>

      {/* A phone has little room for a chat, so the menu hides while one is open */}
      {!(activeTab === "messages" && activeThread) && <BottomMenu activeTab={activeTab} onOpen={setActiveTab} counts={counts} />}
    </div>

      {isEditingInfo && (
        <Modal
          title={t.dash.contactDetails}
          text={t.dash.customersSeeTheseOn}
          onClose={cancelInfo}
          footer={
            <>
              <button type="button" onClick={cancelInfo} className={btnPlain}>{t.dash.cancel}</button>
              <button type="submit" form="info-form" className={btnPrimary}>{t.dash.save}</button>
            </>
          }
        >
          <form id="info-form" onSubmit={handleSaveInfo} className="flex flex-col gap-4">
            <Field label={t.dash.email}>
              <input required type="email" value={infoEmail} onChange={(e) => setInfoEmail(e.target.value)} className={FIELD} />
            </Field>
            <Field label={t.dash.phone}>
              <input required type="tel" value={infoPhone} onChange={(e) => setInfoPhone(e.target.value)} className={FIELD} />
            </Field>
            <Field label={t.dash.location}>
              <input required value={infoLocation} onChange={(e) => setInfoLocation(e.target.value)} className={FIELD} />
            </Field>
            <Field label={t.dash.instagramOptional}>
              <input type="text" inputMode="url" autoComplete="url" value={infoInstagram} onChange={(e) => setInfoInstagram(e.target.value)} placeholder="https://instagram.com/yourshop" className={FIELD} />
            </Field>
            <Field label={t.dash.facebookOptional}>
              <input type="text" inputMode="url" autoComplete="url" value={infoFacebook} onChange={(e) => setInfoFacebook(e.target.value)} placeholder="https://facebook.com/yourshop" className={FIELD} />
            </Field>
          </form>
        </Modal>
      )}

      {(isAddProductOpen || editingProduct) && (
        <ProductForm
          key={editingProduct?.product_uid ?? "new"}
          shopUid={shop.shop_uid}
          product={editingProduct ?? undefined}
          onClose={() => {
            setIsAddProductOpen(false);
            setEditingProduct(null);
          }}
          onSaved={() => router.refresh()}
        />
      )}

      {isAddEventOpen && (
        <AddEventModal
          shopUid={shop.shop_uid}
          universityName={shop.university_status === "approved" ? shop.university_name : null}
          onClose={() => setIsAddEventOpen(false)}
          onCreated={fetchEvents}
        />
      )}

      {cropImageSrc && cropType && (
        <ImageCropModal
          src={cropImageSrc}
          round={cropType === "profile"}
          aspect={cropType === "cover" ? 2.5 : 1}
          title={cropType === "cover" ? t.dash.cropYourCover : t.dash.cropYourPhoto}
          onClose={() => {
            setCropImageSrc(null);
            setCropType(null);
          }}
          onCropped={handleCropComplete}
        />
      )}

      {lightboxSrc && lightboxType && (
        <PhotoWindow
          title={lightboxType === "cover" ? t.dash.coverPhoto : t.dash.profilePhoto}
          src={lightboxSrc}
          onChange={() => {
            (lightboxType === "cover" ? coverInputRef : profileInputRef).current?.click();
            setLightboxSrc(null);
            setLightboxType(null);
          }}
          onRemove={() => handleRemovePhoto(lightboxType)}
          onClose={() => {
            setLightboxSrc(null);
            setLightboxType(null);
          }}
        />
      )}

      {isOrderFormOpen && activeThreadUid && (
        <OrderFormCreator
          shopUid={shop.shop_uid}
          customerUid={activeThreadUid}
          customerName={threads.find((th) => th.customer_uid === activeThreadUid)?.customer_name || t.dash.customer}
          products={liveProducts}
          onClose={() => setIsOrderFormOpen(false)}
          onSent={() => fetchThreads(false)}
        />
      )}

      {isFeeDetailsOpen && (
        <FeeDetailsModal
          onClose={() => setIsFeeDetailsOpen(false)}
          onPay={() => {
            setIsFeeDetailsOpen(false);
            setIsPayFeeOpen(true);
          }}
        />
      )}

      {isPayFeeOpen && (
        <PayFeeModal
          shopUid={shop.shop_uid}
          debt={Number(shop.platform_debt || 0)}
          paymentInfo={paymentInfo}
          onClose={() => setIsPayFeeOpen(false)}
        />
      )}

      {/* Join University Modal */}
      {showAssignUniversity && (
        <JoinUniversityModal
          shopUid={shop.shop_uid}
          onClose={() => setShowAssignUniversity(false)}
        />
      )}

    </>
  );
}
