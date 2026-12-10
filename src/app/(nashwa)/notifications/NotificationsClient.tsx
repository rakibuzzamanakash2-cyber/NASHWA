"use client";

import { useState, useEffect } from "react";
import { connectSocket } from "@/lib/socket-client";
import { useNotificationStore } from "@/zustand/notificationStore";
import { Bell } from "@mynaui/icons-react";

interface Notification {
  notif_uid: string;
  type: string;
  title: string;
  body: string;
  link: string | null;
  is_read: boolean;
  created_at: string;
}

interface Props {
  initialNotifications: Notification[];
  userId: string;
}

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  if (diff < 60000) return "just now";
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return `${Math.floor(diff / 86400000)}d ago`;
}

export default function NotificationsClient({ initialNotifications, userId }: Props) {
  const [notifications, setNotifications] = useState(initialNotifications);
  const [loading, setLoading] = useState(false);
  const resetUserNotifications = useNotificationStore((s) => s.resetUserNotifications);

  useEffect(() => {
    const socket = connectSocket();
    socket.emit("join:user", { userId });

    socket.on("notification:new", (notif: Notification) => {
      setNotifications((prev) => [notif, ...prev]);
    });

    // Mark all as read when page opens
    fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
    }).then(() => {
      resetUserNotifications();
    }).catch(() => {});

    return () => { socket.off("notification:new"); };
  }, [userId]);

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
            <h1 className="text-2xl md:text-3xl font-bold leading-tight">Notifications</h1>
            {unreadCount > 0 && (
              <span className="px-2 py-0.5 bg-brand/10 text-brand text-2xs font-semibold rounded-lg">
                {unreadCount} new
              </span>
            )}
          </div>
          <p className="text-xs text-muted mt-0.5 font-normal">
            Orders, shop approvals and account changes.
          </p>
        </div>
        <button
          onClick={fetchNotifications}
          disabled={loading}
          className="px-3.5 py-1.5 border border-line hover:border-brand hover:text-brand transition-all text-2xs font-semibold rounded-lg bg-white cursor-pointer disabled:opacity-50 shrink-0"
        >
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {loading ? (
        <div className="text-center py-12 text-xs text-muted">Loading notifications...</div>
      ) : notifications.length > 0 ? (
        <div className="card flex flex-col divide-y divide-line overflow-hidden">
          {notifications.map((notif) => (
            <div
              key={notif.notif_uid}
              className={`p-4 flex gap-3.5 items-start justify-between ${
                notif.is_read
                  ? "text-gray-700"
                  : "bg-brand/5"
              }`}
            >
              <div className="flex gap-3 items-start min-w-0">
                <div className={`p-2 rounded-lg shrink-0 ${
                  notif.type === "shop_approved" ? "bg-blue-50 text-blue-600" :
                  notif.type === "order_update" ? "bg-amber-50 text-amber-600" :
                  "bg-brand/10 text-brand"
                }`}>
                  {notif.type === "shop_approved" ? (
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>
                    </svg>
                  ) : notif.type === "order_update" ? (
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/>
                    </svg>
                  ) : notif.type === "report_action" ? (
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
                    </svg>
                  ) : (
                    <Bell size={15} />
                  )}
                </div>

                <div className="min-w-0">
                  <h4 className="text-xs font-bold leading-tight flex items-center gap-2">
                    {notif.title}
                    {!notif.is_read && (
                      <span className="h-1.5 w-1.5 rounded-full bg-brand shrink-0" />
                    )}
                  </h4>
                  <p className="text-2xs font-normal mt-1 text-muted leading-normal">{notif.body}</p>
                  <span className="text-2xs text-muted tabular-nums mt-1.5 block">
                    {timeAgo(notif.created_at)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 border border-dashed border-line rounded-lg bg-gray-50/20 mt-2">
          <div className="w-12 h-12 bg-brand/10 flex items-center justify-center mx-auto mb-3 rounded-lg">
            <Bell stroke={1.5} size={22} className="text-brand" />
          </div>
          <h4 className="text-xs font-bold text-[#1a1a1a]">No notifications yet</h4>
          <p className="text-2xs text-muted mt-1 max-w-xs mx-auto leading-relaxed">
            Order updates and shop news will show here.
          </p>
        </div>
      )}
    </div>
  );
}
