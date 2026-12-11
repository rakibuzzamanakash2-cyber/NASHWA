"use client";

import { useState, useEffect } from "react";
import { connectSocket } from "@/lib/socket-client";
import { useNotificationStore } from "@/zustand/notificationStore";
import { useT } from "@/i18n/client";
import NotificationList, { NotificationItem } from "@/components/NotificationList";
import { EmptyState } from "@/components/PageShell";

interface Props {
  initialNotifications: NotificationItem[];
  userId: string;
}

export default function NotificationsClient({ initialNotifications, userId }: Props) {
  const t = useT();
  const [notifications, setNotifications] = useState(initialNotifications);
  const [loading, setLoading] = useState(false);
  const resetUserNotifications = useNotificationStore((s) => s.resetUserNotifications);

  useEffect(() => {
    const socket = connectSocket();
    socket.emit("join:user", { userId });

    const onNotification = (notif: NotificationItem) => {
      setNotifications((prev) => [notif, ...prev]);
    };
    socket.on("notification:new", onNotification);

    // Mark all as read when page opens
    fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
    }).then(() => {
      resetUserNotifications();
    }).catch(() => {});

    // Remove only this page's listener; the top menu listens too
    return () => { socket.off("notification:new", onNotification); };
  }, [userId, resetUserNotifications]);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/notifications");
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
        
        // Also call PATCH to mark any new ones as read
        await fetch("/api/notifications", {
          method: "PATCH",
          headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
        });
        resetUserNotifications();
      }
    } catch (err) {
      console.error("Error fetching notifications:", err);
    } finally {
      setLoading(false);
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <div className="flex flex-col gap-4 text-left">
      <div className="flex justify-between items-end gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl md:text-3xl font-bold leading-tight">{t.lists.notificationsTitle}</h1>
            {unreadCount > 0 && (
              <span className="px-2 py-0.5 bg-brand/10 text-brand text-2xs font-semibold rounded-lg">
                {t.lists.newCount(unreadCount)}
              </span>
            )}
          </div>
          <p className="text-xs text-muted mt-0.5 font-normal">
            {t.lists.notificationsText}
          </p>
        </div>
        <button
          onClick={fetchNotifications}
          disabled={loading}
          className="px-3.5 py-1.5 border border-line hover:border-brand hover:text-brand transition-all text-2xs font-semibold rounded-lg bg-white cursor-pointer disabled:opacity-50 shrink-0"
        >
          {loading ? t.lists.refreshing : t.lists.refresh}
        </button>
      </div>

      {notifications.length === 0 ? (
        <EmptyState title={t.lists.noNotifications} text={t.lists.noNotificationsText} />
      ) : (
        <NotificationList items={notifications} />
      )}
    </div>
  );
}
