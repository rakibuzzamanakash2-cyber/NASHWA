"use client";

import { useState, useRef, useEffect, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/zustand/authStore";
import { useToastStore } from "@/zustand/toastStore";
import { connectSocket } from "@/lib/socket-client";
import { Bookmark, Bell, ChatMessages } from "@mynaui/icons-react";
import { useNotificationStore } from "@/zustand/notificationStore";

const ITEM = "text-2xs cursor-pointer hover:text-brand transition-colors flex flex-col items-center justify-center gap-1 outline-offset-4";

interface NavItemProps {
  href: string;
  label: string;
  count: number;
  Icon: typeof Bell;
  isAuth: boolean;
  onGuest: (message: string) => void;
  bounce?: boolean;
}

function NavItem({ href, label, count, Icon, isAuth, onGuest, bounce }: NavItemProps) {
  const content = (
    <>
      <span className={`relative ${bounce ? "animate-bounce" : ""}`}>
        <Icon stroke={1.5} size={22} />
        {count > 0 && (
          <span className="absolute -top-2 left-3 min-w-4.5 h-4.5 px-1 rounded-full bg-brand text-white text-[10px] font-bold leading-none flex items-center justify-center">
            {count > 99 ? "99+" : count}
          </span>
        )}
      </span>
      <span className="leading-none hidden lg:block whitespace-nowrap">{label}</span>
    </>
  );
  const name = count > 0 ? `${label}, ${count} new` : label;

  if (!isAuth) {
    return (
      <button type="button" aria-label={label} className={ITEM} onClick={() => onGuest(`Sign in to see your ${label.toLowerCase()}.`)}>
        {content}
      </button>
    );
  }
  return (
    <Link href={href} aria-label={href === "/saved-posts" ? `${label}, ${count}` : name} className={ITEM}>
      {content}
    </Link>
  );
}

export default function NavButton({ serverUser }: { serverUser: any }) {
  const { user, isAuthenticated, setActiveShop } = useAuthStore();
  const router = useRouter();
  const addToast = useToastStore((s) => s.addToast);
  const [isPending, startTransition] = useTransition();

  const currentUser = user || serverUser;
  const isAuth = isAuthenticated || !!serverUser;

  const [dropOpen, setDropOpen] = useState(false);
  const { userUnreadCount, setUserUnreadCount, unreadMessagesCount, setUnreadMessagesCount } = useNotificationStore();
  const [isNewNotif, setIsNewNotif] = useState(false);
  const [savedCount, setSavedCount] = useState(0);
  // If the profile photo can't be loaded, show the first letter instead
  const [photoFailed, setPhotoFailed] = useState(false);
  const photoRef = useRef<HTMLImageElement>(null);

  // The photo can fail before the page is ready, so check it once here too
  useEffect(() => {
    const img = photoRef.current;
    if (img?.complete && img.naturalWidth === 0) setPhotoFailed(true);
  }, [currentUser?.profile_photo_url]);
  const dropRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (dropRef.current && !dropRef.current.contains(e.target as Node)) {
        setDropOpen(false);
      }
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const fetchSavedCount = () => {
    if (!isAuth || !currentUser) return;
    fetch(`/api/user/saved-count?t=${Date.now()}`)
      .then((r) => r.json())
      .then((d) => setSavedCount(d.count || 0))
      .catch(() => {});
  };

  useEffect(() => {
    if (!isAuth || !currentUser) return;
    fetchSavedCount();
    window.addEventListener("saved-posts:updated", fetchSavedCount);
    return () => {
      window.removeEventListener("saved-posts:updated", fetchSavedCount);
    };
  }, [isAuth, currentUser]);

  useEffect(() => {
    if (!isAuth || !currentUser) return;

    fetch("/api/notifications?unread_only=true", {
      headers: { "X-Requested-With": "XMLHttpRequest" },
    })
      .then((r) => r.json())
      .then((d) => setUserUnreadCount(d.total_unread || 0))
      .catch(() => {});

    fetch("/api/chat?unreadCount=true")
      .then((r) => r.json())
      .then((d) => setUnreadMessagesCount(d.unread_count || 0))
      .catch(() => {});

    const socket = connectSocket();
    
    const handleNewNotification = (data: { title: string; unread: number }) => {
      if (data.title && data.title.startsWith("New message from")) {
        fetch("/api/chat?unreadCount=true")
          .then((r) => r.json())
          .then((d) => setUnreadMessagesCount(d.unread_count || 0))
          .catch(() => {});
      } else {
        setUserUnreadCount(data.unread);
        setIsNewNotif(true);
        setTimeout(() => setIsNewNotif(false), 1000);
      }
    };

    socket.on("notification:new", handleNewNotification);

    return () => {
      socket.off("notification:new", handleNewNotification);
    };
  }, [isAuth, currentUser]);

  const approvedShops =
    currentUser?.owned_shops?.filter((s: any) => s.status === "approved") || [];

  const handleSwitch = (shopUid: string | null) => {
    setDropOpen(false);
    startTransition(async () => {
      try {
        const res = await fetch("/api/switch-shop", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "XMLHttpRequest",
          },
          body: JSON.stringify({ activeShopUid: shopUid }),
        });
        const result = await res.json();
        if (res.ok) {
          const sel =
            currentUser?.owned_shops?.find(
              (s: any) => s.shop_uid === shopUid,
            ) || null;
          setActiveShop(sel);
          addToast(result.message, "success");
          router.replace(result.redirect);
        } else {
          addToast(result.message || "Switch failed", "error");
        }
      } catch {
        addToast("Network error", "error");
      }
    });
  };

  const handleGuestClick = (message: string) => {
    addToast(message, "error");
    router.push("/email");
  };

  return (
    <div
      className="flex justify-center items-center gap-5 sm:gap-6 2xl:gap-8 relative"
      ref={dropRef}
    >
      <NavItem href="/saved-posts" label="Saved posts" count={savedCount} Icon={Bookmark} isAuth={isAuth} onGuest={handleGuestClick} />
      <NavItem href="/notifications" label="Notifications" count={userUnreadCount} Icon={Bell} isAuth={isAuth} onGuest={handleGuestClick} bounce={isNewNotif} />
      <NavItem href="/chat" label="Messages" count={unreadMessagesCount} Icon={ChatMessages} isAuth={isAuth} onGuest={handleGuestClick} />

      {/* Profile/My Account */}
      {isAuth && currentUser ? (
        <div className="relative">
          <button
            aria-label="My Account"
            onClick={() => setDropOpen(!dropOpen)}
            className={ITEM}
          >
            {currentUser.profile_photo_url && !photoFailed ? (
              <img
                src={currentUser.profile_photo_url}
                alt={currentUser.username}
                ref={photoRef}
                onError={() => setPhotoFailed(true)}
                className="w-5.5 h-5.5 rounded-full object-cover border border-line"
              />
            ) : (
              <div className="w-5.5 h-5.5 bg-brand leading-none text-white text-xs font-semibold rounded-full flex justify-center items-center">
                {currentUser.username[0].toUpperCase()}
              </div>
            )}
            <p className="leading-none hidden lg:block whitespace-nowrap">My Account</p>
          </button>

          {dropOpen && (
            <div className="absolute top-[calc(100%+12px)] right-0 bg-white border border-line w-60 z-10 flex flex-col p-2 rounded-xl shadow-lg">
              <div className="p-2 border-b border-line flex flex-col gap-1 leading-none">
                <p className="text-sm font-medium truncate">
                  {currentUser.username}
                </p>
                <p className="text-2xs text-muted truncate">
                  {currentUser.email}
                </p>
              </div>

              <div className={`flex flex-col pt-1 ${approvedShops.length > 0 ? "pb-1 border-b border-line" : ""}`}>
                <Link
                  href="/profile"
                  onClick={() => setDropOpen(false)}
                  className="px-4 py-2 text-left text-sm rounded-lg hover:bg-brand/5 hover:text-brand transition-colors"
                >
                  My Profile
                </Link>
                <Link
                  href="/profile?tab=orders"
                  onClick={() => setDropOpen(false)}
                  className="px-4 py-2 text-left text-sm rounded-lg hover:bg-brand/5 hover:text-brand transition-colors"
                >
                  My Orders
                </Link>

                <Link
                  href="/profile?tab=settings"
                  onClick={() => setDropOpen(false)}
                  className="px-4 py-2 text-left text-sm rounded-lg hover:bg-brand/5 hover:text-brand transition-colors"
                >
                  Settings
                </Link>
              </div>

              {approvedShops.length > 0 && (
                <div className="flex flex-col">
                  <p className="p-2 text-xs text-muted">
                    Switch to Shop
                  </p>
                  {approvedShops.map((s: any) => (
                    <button
                      key={s.shop_uid}
                      onClick={() => handleSwitch(s.shop_uid)}
                      disabled={isPending}
                      className="w-full p-2 border border-line flex items-center gap-2 text-left text-xs font-semibold text-gray-700 hover:bg-brand/5 cursor-pointer hover:text-brand transition-colors disabled:opacity-50 rounded-lg"
                    >
                      <div className="w-6 h-6 rounded-full bg-white border border-brand flex items-center justify-center text-2xs font-bold text-brand overflow-hidden shrink-0">
                        {s.profile_photo_url ? (
                          <img
                            src={s.profile_photo_url}
                            alt=""
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          s.shop_name?.[0]?.toUpperCase()
                        )}
                      </div>
                      <span className="truncate">{s.shop_name}</span>
                    </button>
                  ))}
                </div>
              )}

            </div>
          )}
        </div>
      ) : (
        <Link href="/email" className="px-3.5 py-2 rounded-lg bg-brand text-white text-sm font-semibold leading-none whitespace-nowrap hover:bg-brand-dark transition-colors">
          Sign in
        </Link>
      )}
    </div>
  );
}
