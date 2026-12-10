"use client";


import { taka } from "@/lib/taka";
import { useState, useTransition, useEffect, useRef, ChangeEvent } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useToastStore } from "@/zustand/toastStore";
import { useAuthStore } from "@/zustand/authStore";
import { updateShopBio, updateShopInfo } from "./actions";
import ImageCropModal from "@/components/ImageCropModal";
import { uploadImageToCloudinary } from "@/lib/cloudinary-upload";
import AddProductModal from "./AddProductModal";
import EditProductModal from "./EditProductModal";
import AddEventModal from "./AddEventModal";
import EventCountdown from "@/components/EventCountdown";
import ChatBubble from "@/app/(nashwa)/chat/ChatBubble";
import JoinUniversityModal from "./JoinUniversityModal";
import PayFeeModal from "./PayFeeModal";
import { BottomMenu, DashboardTab, SideMenu, TABS, TabHeader } from "./DashboardMenu";
import OverviewTab from "./OverviewTab";
import OrdersTab from "./OrdersTab";
import ProductsTab from "./ProductsTab";
import SettingsTab from "./SettingsTab";
import NotificationList from "@/components/NotificationList";
import { EmptyState } from "@/components/PageShell";
import { useNotificationStore } from "@/zustand/notificationStore";
import { btnDanger, btnPrimary } from "@/lib/buttons";
import OrderFormCreator from "./OrderFormCreator";
import { ArrowLeft, PlusCircle, ListCheck, ChatMessages, X, ChevronsRight } from "@mynaui/icons-react";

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
    inside_delivery_charge?: any;
    outside_delivery_charge?: any;
    free_on_campus_delivery?: boolean;
    reaction_count?: number;
    comment_count?: number;
    original_price?: string | number | null;
    discount_percent?: string | number | null;
    category?: string | null;
    product_type?: string;
    status?: string;
    variants?: any;
    image_urls?: string[];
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

interface Message {
  message_uid: string;
  sender_uid: string;
  receiver_uid: string;
  shop_uid: string;
  sender_role: string;
  message_text: string;
  message_type: string;
  image_url: string | null;
  form_data: any;
  product_ref_uid: string | null;
  created_at: string;
  sender_name: string;
  sender_avatar: string | null;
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
}

export default function DashboardClient({ shop, user, products = [], recentOrders = [], paymentInfo = null }: DashboardClientProps) {
  const router = useRouter();
  const addToast = useToastStore((s) => s.addToast);
  const { setActiveShop } = useAuthStore();
  const [isPending, startTransition] = useTransition();
  const shopUnreadCount = useNotificationStore((store) => store.shopUnreadCount);
  const [isPayFeeOpen, setIsPayFeeOpen] = useState(false);
  const liveProducts = products.filter((p) => p.status !== "event_pending");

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
    if (!confirm(`Are you sure you want to remove the shop's ${type} photo?`)) return;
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
        addToast(`Shop ${type} photo removed.`, "success");
        router.refresh();
      } else {
        const d = await res.json();
        addToast(d.message || "Failed to remove photo", "error");
      }
    } catch {
      addToast("Network error", "error");
    }
  };

  const dataURLtoBlob = (dataurl: string) => {
    const arr = dataurl.split(",");
    const mime = arr[0].match(/:(.*?);/)?.[1] || "image/jpeg";
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
      u8arr[n] = bstr.charCodeAt(n);
    }
    return new Blob([u8arr], { type: mime });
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

  const handleCropComplete = async (croppedDataUrl: string) => {
    setCropImageSrc(null);
    const type = cropType;
    setCropType(null);

    const croppedBlob = dataURLtoBlob(croppedDataUrl);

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
          addToast("Cover photo updated successfully!", "success");
          router.refresh();
        } else {
          const d = await res.json();
          addToast(d.message || "Failed to save cover photo", "error");
        }
      } catch (err: any) {
        addToast(err.message || "Failed to upload cover photo", "error");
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
          addToast("Profile photo updated successfully!", "success");
          router.refresh();
        } else {
          const d = await res.json();
          addToast(d.message || "Failed to save profile photo", "error");
        }
      } catch (err: any) {
        addToast(err.message || "Failed to upload profile photo", "error");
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

  const [notifications, setNotifications] = useState<any[]>([]);
  const [loadingNotifications, setLoadingNotifications] = useState(false);

  const fetchShopNotifications = async () => {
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
  };

  const markShopNotificationsRead = async () => {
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
  };

  useEffect(() => {
    if (activeTab === "notifications") {
      fetchShopNotifications();
      markShopNotificationsRead();
      window.dispatchEvent(new Event("shop-notifications:read"));
    }
  }, [activeTab, shop.shop_uid]);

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

  useEffect(() => {
    setOrdersList(recentOrders);
  }, [recentOrders]);

  const handleUpdateOrderStatus = async (orderUid: string, newStatus: "confirmed" | "completed" | "cancelled") => {
    const question = {
      confirmed: "Confirm this order? The customer will be told.",
      completed: "Mark this order as delivered? You can't change it after this.",
      cancelled: "Cancel this order? You can't undo it.",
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
        addToast(newStatus === "completed" ? "Order marked as delivered" : `Order ${newStatus}`, "success");
        setOrdersList((prev) =>
          prev.map((order) =>
            order.order_uid === orderUid ? { ...order, status: newStatus } : order
          )
        );
        router.refresh();
      } else {
        addToast(data.error || "Failed to update order status", "error");
      }
    } catch {
      addToast("Network error. Failed to update order status.", "error");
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
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [isAddEventOpen, setIsAddEventOpen] = useState(false);
  const [showAssignUniversity, setShowAssignUniversity] = useState(false);

  // Feasts & Events state
  const [myEvents, setMyEvents] = useState<CampusEvent[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(false);

  // Chat Messages state
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [loadingThreads, setLoadingThreads] = useState(false);
  const [activeThreadUid, setActiveThreadUid] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<Message[]>([]);
  const [replyText, setReplyText] = useState("");
  const [sendingReply, setSendingReply] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const [isOrderFormOpen, setIsOrderFormOpen] = useState(false);

  // Load events when Event tab is activated
  useEffect(() => {
    if (activeTab !== "events") return;

    const fetchEvents = async () => {
      setLoadingEvents(true);
      try {
        const res = await fetch(`/api/events?shopUid=${encodeURIComponent(shop.shop_uid)}`);
        const data = await res.json();
        if (res.ok && data.success) {
          setMyEvents(data.events || []);
        }
      } catch (err) {
        console.error("Error fetching events:", err);
      } finally {
        setLoadingEvents(false);
      }
    };
    fetchEvents();
  }, [activeTab, shop.shop_uid]);

  const fetchThreads = async (showLoading = true) => {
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
  };

  // Loaded on every tab, because the menu shows how many messages are unread
  useEffect(() => {
    fetchThreads(true);
  }, [shop.shop_uid]);

  // Listen to global socket notifications to re-fetch threads in real-time
  useEffect(() => {
    const { connectSocket } = require("@/lib/socket-client");
    const socket = connectSocket();

    const handleNewNotification = (data: any) => {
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
  }, [shop.shop_uid]);

  // Fetch messages log when a chat thread is selected
  useEffect(() => {
    if (activeTab !== "messages" || !activeThreadUid) return;

    let active = true;
    const fetchChatLog = async () => {
      try {
        const res = await fetch(
          `/api/chat?shopUid=${encodeURIComponent(shop.shop_uid)}&customerUid=${encodeURIComponent(activeThreadUid)}&isSellerView=true`
        );
        const data = await res.json();
        if (active && res.ok && data.success) {
          setChatMessages(data.messages || []);
        }
      } catch (err) {
        console.error("Error fetching chat log:", err);
      }
    };

    fetchChatLog();

    const { connectSocket } = require("@/lib/socket-client");
    const socket = connectSocket();
    socket.emit("join:chat", { shopId: shop.shop_uid, userId: activeThreadUid });

    const handleNewMessage = (message: Message) => {
      const isThisThread =
        message.shop_uid === shop.shop_uid &&
        (message.sender_uid === activeThreadUid || message.receiver_uid === activeThreadUid);
      if (active && isThisThread) {
        setChatMessages((prev) => {
          // An order form is sent again when its status changes
          if (prev.some((m) => m.message_uid === message.message_uid)) {
            return prev.map((m) => (m.message_uid === message.message_uid ? message : m));
          }
          return [...prev, message];
        });

        setThreads((prev) =>
          prev.map((t) =>
            t.customer_uid === activeThreadUid
              ? { ...t, last_message: message.message_text, last_message_time: message.created_at }
              : t
          )
        );
      }
    };

    socket.on("chat:message", handleNewMessage);

    return () => {
      active = false;
      socket.emit("leave:chat", { shopId: shop.shop_uid, userId: activeThreadUid });
      socket.off("chat:message", handleNewMessage);
    };
  }, [activeTab, activeThreadUid, shop.shop_uid]);

  // Scroll to bottom when messages list updates
  useEffect(() => {
    if (activeTab === "messages" && activeThreadUid) {
      chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [chatMessages, activeTab, activeThreadUid]);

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
          addToast("Switched to Customer Mode", "success");
          setActiveShop(null);
          router.replace(result.redirect || "/profile");
        } else {
          addToast(result.redirect || "Failed to switch mode", "error");
        }
      } catch (error) {
        addToast("Network error! Please try again.", "error");
      }
    });
  };

  const handleSaveBio = async () => {
    const res = await updateShopBio(shop.shop_uid, bioText);
    if (res.success) {
      addToast("Bio updated successfully!", "success");
      setIsEditingBio(false);
    } else {
      addToast(res.error || "Failed to update bio", "error");
    }
  };

  const handleDeleteEvent = async (eventUid: string) => {
    if (!confirm("Are you sure you want to delete this campus event?")) return;
    try {
      const res = await fetch(`/api/events?eventUid=${encodeURIComponent(eventUid)}`, {
        method: "DELETE",
        headers: { "X-Requested-With": "XMLHttpRequest" }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        addToast("Event deleted successfully", "success");
        setMyEvents((prev) => prev.filter((e) => e.event_uid !== eventUid));
      } else {
        addToast(data.message || "Failed to delete event", "error");
      }
    } catch (err) {
      addToast("Network error", "error");
    }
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
       addToast("Shop information updated successfully!", "success");
       setIsEditingInfo(false);
     } else {
       addToast(res.error || "Failed to update information", "error");
     }
  };

  const handleDeleteProduct = async (productUid: string) => {
    if (!confirm("Are you sure you want to delete this product?")) return;
    try {
      const res = await fetch(`/api/products/${productUid}`, {
        method: "DELETE",
        headers: { "X-Requested-With": "XMLHttpRequest" }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        addToast("Product deleted successfully", "success");
        router.refresh();
      } else {
        addToast(data.error || "Failed to delete product", "error");
      }
    } catch {
      addToast("Network error. Failed to delete product.", "error");
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !activeThreadUid) return;

    setSendingReply(true);
    const originalText = replyText;
    setReplyText("");

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
        body: JSON.stringify({
          shopUid: shop.shop_uid,
          receiverUid: activeThreadUid,
          messageText: originalText,
          isShopMode: true,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        // Relying on Socket.io for adding the message to the chat
        
        // Update threads list locally to show the last reply
        setThreads((prev) =>
          prev.map((t) =>
            t.customer_uid === activeThreadUid
              ? { ...t, last_message: originalText, last_message_time: new Date().toISOString() }
              : t
          )
        );
      } else {
        addToast(data.error || "Failed to send reply", "error");
        setReplyText(originalText);
      }
    } catch (err) {
      addToast("Network error, failed to send reply", "error");
      setReplyText(originalText);
    } finally {
      setSendingReply(false);
    }
  };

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
                <p className="font-bold">Customers can&apos;t see your shop right now</p>
                <p>Pay the Nashwa fee of {taka(shop.platform_debt)} to open it again.</p>
              </div>
              <button type="button" onClick={() => setIsPayFeeOpen(true)} className={btnPrimary}>Pay fee</button>
            </div>
          )}

          {activeTab === "overview" && (
            <OverviewTab
              shopName={shop.shop_name}
              orders={ordersList}
              revenue={Number(shop.total_revenue || 0)}
              debt={Number(shop.platform_debt || 0)}
              unreadMessages={unreadMessages}
              setup={[
                { label: "Add a profile photo", done: !!shop.profile_photo_url, tab: "settings" },
                { label: "Add a cover photo", done: !!shop.cover_photo_url, tab: "settings" },
                { label: "Write about your shop", done: !!shop.shop_bio, tab: "settings" },
                { label: "Join your university", done: !!shop.university_name && shop.university_status !== "rejected", tab: "settings" },
                { label: "Add your first product", done: products.length > 0, tab: "posts" },
              ]}
              onOpen={setActiveTab}
              onAddProduct={() => setIsAddProductOpen(true)}
              onPayFee={() => setIsPayFeeOpen(true)}
              onUpdateOrder={handleUpdateOrderStatus}
            />
          )}

          {activeTab === "orders" && (
            <OrdersTab
              orders={ordersList}
              onUpdate={handleUpdateOrderStatus}
              canMessage={(buyerUid) => threads.some((thread) => thread.customer_uid === buyerUid)}
              onMessage={(buyerUid) => {
                setChatMessages([]);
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
              <TabHeader title="Events" text="Host a feast, food stall or fair and add your products to it.">
                <button type="button" onClick={() => setIsAddEventOpen(true)} className={btnPrimary}>
                  <PlusCircle size={18} /> Add event
                </button>
              </TabHeader>
              {loadingEvents ? (
                <div className="skeleton h-56" />
              ) : myEvents.length === 0 ? (
                <EmptyState title="You have no events yet" text="Give it a name, a place and a date. It shows on the Feasts & events page." />
              ) : (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {myEvents.map((event) => (
                    <article key={event.event_uid} className="card flex flex-col overflow-hidden">
                      <div className="gamcha relative h-36">
                        {event.image_url && <img src={event.image_url} alt="" className="absolute inset-0 h-full w-full object-cover" />}
                      </div>
                      <div className="flex flex-1 flex-col gap-3 p-4">
                        <div>
                          <h2 className="text-lg font-bold leading-tight">{event.title}</h2>
                          <p className="text-sm text-muted">{[event.venue, event.host_name].filter(Boolean).join(", ")}</p>
                        </div>
                        {event.description && <p className="line-clamp-2 text-sm">{event.description}</p>}
                        <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
                          <EventCountdown endsAt={event.ends_at} />
                          <button type="button" onClick={() => handleDeleteEvent(event.event_uid)} className={btnDanger}>Delete event</button>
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
              
              {/* Left Pane: Customer Threads list */}
              <div className={`${activeThreadUid ? "hidden md:flex" : "flex"} w-full md:w-64 xl:w-80 md:border-r border-line flex-col overflow-hidden shrink-0`}>
                <div className="p-4 border-b border-line bg-gray-50/50">
                  <h1 className="text-xl font-bold leading-tight">Messages</h1>
                  <p className="text-2xs text-muted font-normal mt-0.5">Messages from your customers.</p>
                </div>

                <div className="flex-1 overflow-y-auto p-2 flex flex-col gap-1.5">
                  {loadingThreads ? (
                    <div className="text-center py-8 text-xs text-muted font-normal">Loading conversations...</div>
                  ) : threads.length > 0 ? (
                    threads.map((thread) => {
                      const isActive = activeThreadUid === thread.customer_uid;
                      const hasUnread = !!(thread.unread_count && thread.unread_count > 0);
                      return (
                        <button
                          key={thread.customer_uid}
                          onClick={() => {
                            if (isActive) {
                              setActiveThreadUid(null);
                            } else {
                              setActiveThreadUid(thread.customer_uid);
                              setChatMessages([]);
                              // Clear unread count locally when thread is clicked
                              setThreads((prev) =>
                                prev.map((t) =>
                                  t.customer_uid === thread.customer_uid
                                    ? { ...t, unread_count: 0 }
                                    : t
                                )
                              );
                            }
                          }}
                          className={`w-full p-3 text-left flex gap-3 transition-all cursor-pointer border ${
                            isActive
                              ? "border-brand bg-brand/5 text-brand"
                              : "border-transparent border-b-gray-50 bg-white text-[#1a1a1a] hover:bg-gray-50/30"
                          }`}
                        >
                          <div className="relative h-10 w-10 rounded-full overflow-hidden border border-line bg-[#f4ecea] flex items-center justify-center shrink-0">
                            {thread.customer_avatar ? (
                              <img src={thread.customer_avatar} alt={thread.customer_name} className="h-full w-full object-cover" />
                            ) : (
                              <div className="text-xs uppercase font-bold text-brand">{thread.customer_name.slice(0, 2).toUpperCase()}</div>
                            )}
                          </div>
                          
                          <div className="min-w-0 flex-1 flex flex-col justify-between">
                            <div className="flex items-center justify-between gap-1.5">
                              <h4 className={`text-xs truncate ${hasUnread ? "font-bold text-brand" : "font-bold"}`}>{thread.customer_name}</h4>
                              <span className="text-2xs text-muted tabular-nums">
                                {new Date(thread.last_message_time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-2 mt-0.5 min-w-0">
                              <p className={`text-2xs truncate ${hasUnread ? "font-bold text-gray-800" : "text-muted font-normal"}`}>{thread.last_message}</p>
                              {hasUnread && (
                                <span className="bg-brand text-white text-2xs font-bold px-1.5 py-0.5 rounded-lg min-w-[16px] h-[16px] flex items-center justify-center shrink-0 animate-pulse">
                                  {thread.unread_count}
                                </span>
                              )}
                            </div>
                          </div>
                        </button>
                      );
                    })
                  ) : (
                    <div className="text-center px-4 py-12 text-sm text-muted">
                      No messages yet. Customers can write to you from your shop page.
                    </div>
                  )}
                </div>
              </div>

              {/* Right Pane: Active Chat Conversation Log */}
              <div className={`${activeThreadUid ? "flex" : "hidden md:flex"} flex-1 min-w-0 flex-col bg-white overflow-hidden`}>
                {activeThreadUid ? (
                  <>
                    {/* Chat Box Header */}
                    <div className="px-2 md:px-5 py-3 border-b border-line bg-white flex items-center gap-3 shrink-0">
                      <button
                        type="button"
                        onClick={() => setActiveThreadUid(null)}
                        aria-label="Back to conversations"
                        className="md:hidden p-2 text-[#1a1a1a] cursor-pointer"
                      >
                        <ArrowLeft size={20} />
                      </button>
                      <div className="relative h-9 w-9 rounded-full overflow-hidden border border-line bg-[#f4ecea] flex items-center justify-center shrink-0">
                        {threads.find(t => t.customer_uid === activeThreadUid)?.customer_avatar ? (
                          <img
                            src={threads.find(t => t.customer_uid === activeThreadUid)?.customer_avatar || ""}
                            alt="avatar"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="text-xs font-bold text-brand">
                            {threads.find(t => t.customer_uid === activeThreadUid)?.customer_name.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                      </div>
                      <div>
                        <h4 className="font-bold text-sm text-[#1a1a1a]">
                          {threads.find(t => t.customer_uid === activeThreadUid)?.customer_name}
                        </h4>
                        <p className="text-2xs text-muted font-normal">Customer</p>
                      </div>
                    </div>

                    {/* Messages Scroll Stream */}
                    <div className="flex-1 p-3 md:p-5 overflow-y-auto flex flex-col gap-4">
                       {chatMessages.map((msg) => {
                        const isMe = msg.sender_role === "seller";
                        return (
                          <div
                            key={msg.message_uid}
                            className={`flex flex-col max-w-[92%] md:max-w-[70%] ${isMe ? "self-end items-end" : "self-start items-start"}`}
                          >
                            <ChatBubble msg={msg} currentUserId={user.uid} isSellerView={true} />
                            <span className="text-2xs text-muted mt-1 tabular-nums px-1">
                              {new Date(msg.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                            </span>
                          </div>
                        );
                      })}
                      <div ref={chatEndRef} />
                    </div>

                    {/* Chat Reply Form */}
                    <form onSubmit={handleSendReply} className="p-2 md:p-4 border-t border-line bg-white flex gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setIsOrderFormOpen(true)}
                        disabled={liveProducts.length === 0}
                        title={liveProducts.length === 0 ? "Add a product first" : "Send an order form"}
                        className="h-10 px-3 border border-brand text-brand hover:bg-brand hover:text-white disabled:opacity-40 text-xs font-bold whitespace-nowrap transition-colors flex items-center gap-1.5 cursor-pointer shrink-0 rounded-lg"
                      >
                        <ListCheck size={16} />
                        <span className="sr-only sm:not-sr-only">Order form</span>
                      </button>
                      <input
                        type="text"
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder="Write a reply"
                        disabled={sendingReply}
                        className="flex-1 min-w-0 text-xs border border-line rounded-lg px-4 py-2.5 outline-none focus:border-brand transition-all bg-gray-50/50"
                      />
                      <button
                        type="submit"
                        disabled={sendingReply || !replyText.trim()}
                        className="w-10 h-10 bg-brand hover:bg-brand-dark disabled:opacity-40 text-white rounded-lg transition-colors flex items-center justify-center cursor-pointer shrink-0"
                        title="Send reply"
                      >
                        <ChevronsRight size={16} />
                      </button>
                    </form>
                  </>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-center text-xs text-muted font-normal">
                    <ChatMessages size={36} className="text-brand/20 mb-2" />
                    <p className="font-semibold text-sm">Choose a conversation</p>
                    <p className="text-2xs text-muted mt-0.5">Choose a customer on the left to read and reply.</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === "notifications" && (
            <>
              <TabHeader title="Notifications" text="New orders, followers and comments." />
              {loadingNotifications ? (
                <div className="skeleton h-40" />
              ) : notifications.length === 0 ? (
                <EmptyState title="No notifications yet" text="New orders and followers will show here." />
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
          </div>
        </div>
      </div>

      {/* A phone has little room for a chat, so the menu hides while one is open */}
      {!(activeTab === "messages" && activeThreadUid) && <BottomMenu activeTab={activeTab} onOpen={setActiveTab} counts={counts} />}
    </div>

      {/* EDIT INFO MODAL */}
      {isEditingInfo && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-line w-full max-w-md p-6 shadow-2xl rounded-3xl flex flex-col gap-4 animate-in zoom-in-95 duration-200">
            <div>
              <h3 className="text-lg font-bold">Edit contact details</h3>
              <p className="text-xs text-muted font-normal mt-0.5">
                Customers see these on your shop page.
              </p>
            </div>

            <form onSubmit={handleSaveInfo} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-muted">Shop Email</label>
                <input
                  type="email"
                  value={infoEmail}
                  onChange={(e) => setInfoEmail(e.target.value)}
                  required
                  className="w-full text-sm p-2 border border-line focus:border-brand outline-none font-normal rounded-xl"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-muted">Shop Phone</label>
                <input
                  type="text"
                  value={infoPhone}
                  onChange={(e) => setInfoPhone(e.target.value)}
                  required
                  className="w-full text-sm p-2 border border-line focus:border-brand outline-none font-normal rounded-xl"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-muted">Location</label>
                <input
                  type="text"
                  value={infoLocation}
                  onChange={(e) => setInfoLocation(e.target.value)}
                  required
                  className="w-full text-sm p-2 border border-line focus:border-brand outline-none font-normal rounded-xl"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-muted">Instagram Link (Optional)</label>
                <input
                  type="text"
                  value={infoInstagram}
                  onChange={(e) => setInfoInstagram(e.target.value)}
                  placeholder="https://instagram.com/username"
                  className="w-full text-sm p-2 border border-line focus:border-brand outline-none font-normal rounded-xl"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-muted">Facebook Link (Optional)</label>
                <input
                  type="text"
                  value={infoFacebook}
                  onChange={(e) => setInfoFacebook(e.target.value)}
                  placeholder="https://facebook.com/username"
                  className="w-full text-sm p-2 border border-line focus:border-brand outline-none font-normal rounded-xl"
                />
              </div>

              <div className="flex justify-end gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => {
                    setInfoEmail(shop.shop_email);
                    setInfoPhone(shop.shop_phone);
                    setInfoLocation(shop.shop_location);
                    setInfoInstagram(shop.instagram_url || "");
                    setInfoFacebook(shop.facebook_url || "");
                    setIsEditingInfo(false);
                  }}
                  className="px-4 py-2 border border-line hover:bg-gray-50 text-xs font-semibold text-muted rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-brand border border-brand hover:bg-white hover:text-brand text-white text-xs font-semibold transition-all rounded-xl cursor-pointer shadow-sm"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD PRODUCT MODAL */}
      {isAddProductOpen && (
        <AddProductModal
          shopUid={shop.shop_uid}
          onClose={() => setIsAddProductOpen(false)}
          onCreated={() => router.refresh()}
        />
      )}

      {/* EDIT PRODUCT MODAL */}
      {editingProduct && (
        <EditProductModal
          product={editingProduct}
          onClose={() => setEditingProduct(null)}
          onUpdated={() => router.refresh()}
        />
      )}

      {/* ADD EVENT MODAL */}
      {isAddEventOpen && (
        <AddEventModal
          shopUid={shop.shop_uid}
          onClose={() => setIsAddEventOpen(false)}
          onCreated={() => {
            // Force active events tab to reload
            setActiveTab("events");
          }}
        />
      )}

      {/* Interactive Crop Modal */}
      {cropImageSrc && cropType && (
        <ImageCropModal
          src={cropImageSrc}
          circularCrop={cropType === "profile"}
          aspect={cropType === "cover" ? 2.5 : 1}
          title={cropType === "cover" ? "Crop your cover" : "Crop your photo"}
          onClose={() => {
            setCropImageSrc(null);
            setCropType(null);
          }}
          onCropComplete={handleCropComplete}
        />
      )}

      {/* Custom View Photo Modal */}
      {lightboxSrc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-xs" onClick={() => { setLightboxSrc(null); setLightboxType(null); }} />
          <div className="relative z-10 bg-white border border-line shadow-2xl rounded-3xl max-w-lg w-full overflow-hidden flex flex-col items-center">
            
            <div className="w-full px-5 py-4 border-b border-line flex items-center justify-between bg-gray-50">
              <span className="text-xs font-bold text-[#1a1a1a]">
                Photo
              </span>
              <button
                onClick={() => { setLightboxSrc(null); setLightboxType(null); }}
                className="text-muted hover:text-brand outline-none"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 w-full flex justify-center items-center bg-[#fafafa]">
              <div className="relative w-full aspect-video rounded-2xl overflow-hidden border border-line shadow-sm bg-white">
                <Image src={lightboxSrc} alt="Shop view" fill className="object-contain" />
              </div>
            </div>

            <div className="w-full border-t border-line px-5 py-4 flex gap-3 justify-end bg-white">
              <button
                onClick={() => {
                  setLightboxSrc(null);
                  const type = lightboxType;
                  setLightboxType(null);
                  if (type === "profile") profileInputRef.current?.click();
                  if (type === "cover") coverInputRef.current?.click();
                }}
                className="text-xs font-semibold px-4 py-2 border border-brand text-brand hover:bg-brand hover:text-white rounded-xl transition-all shadow-xs"
              >
                Change Photo
              </button>
              
              <button
                onClick={() => lightboxType && handleRemovePhoto(lightboxType)}
                className="text-xs font-semibold px-4 py-2 border border-red-200 text-red-600 hover:bg-red-50 rounded-xl transition-all shadow-xs"
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}

      {isOrderFormOpen && activeThreadUid && (
        <OrderFormCreator
          shopUid={shop.shop_uid}
          customerUid={activeThreadUid}
          customerName={threads.find((t) => t.customer_uid === activeThreadUid)?.customer_name || "The customer"}
          products={liveProducts}
          onClose={() => setIsOrderFormOpen(false)}
          onSent={() => fetchThreads(false)}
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
