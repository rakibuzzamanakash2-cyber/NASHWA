"use client";

import React, { useEffect } from "react";
import LogoMark from "@/components/LogoMark";
import { Bell, Cog } from "@mynaui/icons-react";
import SwitchToProfileButton from "./SwitchToProfileButton";
import { connectSocket } from "@/lib/socket-client";
import { useNotificationStore } from "@/zustand/notificationStore";
import { useT } from "@/i18n/client";
import LanguageSwitch from "@/i18n/LanguageSwitch";

interface ShopNavbarProps {
  shopName: string;
  shopUid: string;
}

const ShopNavbar = ({ shopName, shopUid }: ShopNavbarProps) => {
  const t = useT();
  const { shopUnreadCount, setShopUnreadCount, resetShopNotifications } = useNotificationStore();


  useEffect(() => {
    const fetchUnreadCount = async () => {
      try {
        const res = await fetch(`/api/notifications?unread_only=true&shopUid=${encodeURIComponent(shopUid)}`, {
          headers: { "X-Requested-With": "XMLHttpRequest" }
        });
        const data = await res.json();
        if (res.ok) {
          setShopUnreadCount(data.total_unread || 0);
        }
      } catch (err) {
        console.error("Error fetching shop unread count:", err);
      }
    };

    fetchUnreadCount();

    // Listen for local tab read triggers
    const handleRead = () => {
      resetShopNotifications();
    };
    window.addEventListener("shop-notifications:read", handleRead);

    // Listen for real-time order/follow notifications
    const socket = connectSocket();
    socket.on("notification:new", fetchUnreadCount);

    return () => {
      window.removeEventListener("shop-notifications:read", handleRead);
      socket.off("notification:new", fetchUnreadCount);
    };
  }, [shopUid, setShopUnreadCount, resetShopNotifications]);

  const handleBellClick = () => {
    window.dispatchEvent(new Event("shop-notifications:open"));
  };

  const handleCogClick = () => {
    window.dispatchEvent(new Event("shop-settings:open"));
  };

  const iconButton = "relative flex h-10 w-10 items-center justify-center cursor-pointer hover:bg-page transition-colors";

  return (
    <header className="relative z-40 shrink-0 flex items-center justify-between gap-3 border-b border-line bg-white px-3 py-2 md:px-5">
      <button
        type="button"
        onClick={() => window.dispatchEvent(new Event("shop-posts:open"))}
        className="flex min-w-0 items-center gap-2.5 text-left cursor-pointer"
      >
        <LogoMark size={36} />
        <span className="min-w-0">
          <span className="block text-xl font-bold leading-none text-brand">Nashwa</span>
          <span className="mt-1 block truncate text-sm leading-tight">{shopName}</span>
        </span>
      </button>

      <div className="flex items-center gap-1 shrink-0">
        <LanguageSwitch className="px-2 text-sm" />
        <button type="button" onClick={handleBellClick} aria-label={t.dash.notificationsXNew(shopUnreadCount)} className={`${iconButton} md:hidden`}>
          <Bell size={22} stroke={1.5} />
          {shopUnreadCount > 0 && (
            <span className="absolute top-1 left-5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold leading-none text-white">
              {shopUnreadCount > 99 ? "99+" : shopUnreadCount}
            </span>
          )}
        </button>
        <button type="button" onClick={handleCogClick} aria-label={t.dash.shopSettings} className={`${iconButton} md:hidden`}>
          <Cog size={22} stroke={1.5} />
        </button>
        <SwitchToProfileButton />
      </div>
    </header>
  );
};

export default ShopNavbar;
