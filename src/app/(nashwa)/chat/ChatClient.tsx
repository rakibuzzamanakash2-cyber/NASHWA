"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ChatMessages, Search } from "@mynaui/icons-react";
import Conversation from "@/components/chat/Conversation";
import ThreadRow, { ChatAvatar } from "@/components/chat/ThreadRow";
import { connectSocket } from "@/lib/socket-client";
import { useNotificationStore } from "@/zustand/notificationStore";

interface Thread {
  shop_uid: string;
  shop_name: string;
  shop_avatar: string | null;
  last_message: string;
  last_message_time?: string;
  unread_count?: number;
}

interface ShopResult {
  shop_uid: string;
  shop_name: string;
  profile_photo_url: string | null;
  university_name: string | null;
  shop_location: string;
}

interface ChatClientProps {
  initialShopId: string | null;
  currentUserId: string;
}

export default function ChatClient({ initialShopId, currentUserId }: ChatClientProps) {
  const setUnreadMessagesCount = useNotificationStore((s) => s.setUnreadMessagesCount);
  const [threads, setThreads] = useState<Thread[]>([]);
  // A shop without messages yet, opened from its page or from the search
  const [newShop, setNewShop] = useState<Thread | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeShopId, setActiveShopId] = useState<string | null>(initialShopId);
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<ShopResult[]>([]);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadThreads = useCallback(async () => {
    try {
      const res = await fetch("/api/chat?listThreads=true");
      const data = await res.json();
      if (res.ok) setThreads(data.threads || []);
    } catch (err) {
      console.error("Couldn't load conversations:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // The list is only set after the request finishes
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadThreads();
    const socket = connectSocket();
    const onNotification = (data: { title?: string }) => {
      if (data?.title?.startsWith("New message from")) loadThreads();
    };
    socket.on("notification:new", onNotification);
    return () => {
      socket.off("notification:new", onNotification);
    };
  }, [loadThreads]);

  useEffect(() => {
    if (!initialShopId) return;
    fetch(`/api/shops/${encodeURIComponent(initialShopId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.shop) {
          setNewShop({ shop_uid: data.shop.shop_uid, shop_name: data.shop.shop_name, shop_avatar: data.shop.profile_photo_url, last_message: "New conversation" });
        }
      })
      .catch(() => {});
  }, [initialShopId]);

  const unreadOf = (thread: Thread) => (thread.shop_uid === activeShopId ? 0 : thread.unread_count || 0);
  const totalUnread = threads.reduce((sum, thread) => sum + unreadOf(thread), 0);
  useEffect(() => {
    if (!loading) setUnreadMessagesCount(totalUnread);
  }, [loading, totalUnread, setUnreadMessagesCount]);

  const handleSearch = (value: string) => {
    setSearch(value);
    if (timerRef.current) clearTimeout(timerRef.current);
    if (!value.trim()) return setResults([]);
    timerRef.current = setTimeout(async () => {
      try {
        const data = await (await fetch(`/api/search?q=${encodeURIComponent(value)}`)).json();
        setResults(data.shops || []);
      } catch {
        setResults([]);
      }
    }, 300);
  };

  const open = (shopUid: string) => {
    setActiveShopId(shopUid);
    setThreads((prev) => prev.map((thread) => (thread.shop_uid === shopUid ? { ...thread, unread_count: 0 } : thread)));
  };

  const all = newShop && !threads.some((thread) => thread.shop_uid === newShop.shop_uid) ? [newShop, ...threads] : threads;
  const matching = all.filter((thread) => thread.shop_name.toLowerCase().includes(search.trim().toLowerCase()));
  const otherShops = results.filter((shop) => !all.some((thread) => thread.shop_uid === shop.shop_uid));
  const active = all.find((thread) => thread.shop_uid === activeShopId);

  return (
    <div className="card flex h-full w-full overflow-hidden">
      <aside className={`${activeShopId ? "hidden md:flex" : "flex"} w-full shrink-0 flex-col border-line md:w-72 md:border-r lg:w-80`}>
        <div className="flex flex-col gap-3 border-b border-line p-4">
          <h1 className="text-xl font-bold leading-tight">Messages</h1>
          <label className="flex items-center gap-2 rounded-lg border border-line px-3 py-2 focus-within:border-brand">
            <Search size={17} className="shrink-0 text-muted" />
            <input value={search} onChange={(e) => handleSearch(e.target.value)} placeholder="Find a shop" aria-label="Find a shop" className="w-full bg-transparent text-sm leading-tight outline-none" />
          </label>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {loading ? (
            <div className="flex flex-col gap-3 p-4">
              {[1, 2, 3].map((i) => <div key={i} className="skeleton h-12" />)}
            </div>
          ) : (
            <>
              {matching.map((thread) => (
                <ThreadRow
                  key={thread.shop_uid}
                  name={thread.shop_name}
                  avatar={thread.shop_avatar}
                  text={thread.last_message}
                  time={thread.last_message_time}
                  unread={unreadOf(thread)}
                  isActive={thread.shop_uid === activeShopId}
                  onClick={() => open(thread.shop_uid)}
                />
              ))}
              {otherShops.length > 0 && <p className="px-4 pt-4 pb-1 text-sm font-semibold">Other shops</p>}
              {otherShops.map((shop) => (
                <ThreadRow
                  key={shop.shop_uid}
                  name={shop.shop_name}
                  avatar={shop.profile_photo_url}
                  text={shop.university_name || shop.shop_location}
                  onClick={() => {
                    setNewShop({ shop_uid: shop.shop_uid, shop_name: shop.shop_name, shop_avatar: shop.profile_photo_url, last_message: "New conversation" });
                    setActiveShopId(shop.shop_uid);
                    handleSearch("");
                  }}
                />
              ))}
              {matching.length === 0 && otherShops.length === 0 && (
                <p className="px-6 py-10 text-center text-sm text-muted">
                  {search.trim() ? "No shop has this name." : "No messages yet. Find a shop above and ask about a product."}
                </p>
              )}
            </>
          )}
        </div>
      </aside>

      <section className={`${activeShopId ? "flex" : "hidden md:flex"} min-w-0 flex-1 flex-col`}>
        {active ? (
          <>
            <header className="flex shrink-0 items-center gap-3 border-b border-line px-3 py-2.5 md:px-5">
              <button type="button" onClick={() => setActiveShopId(null)} aria-label="Back to conversations" className="-ml-1 p-2 cursor-pointer md:hidden">
                <ArrowLeft size={22} />
              </button>
              <ChatAvatar name={active.shop_name} url={active.shop_avatar} size="h-10 w-10 text-base" />
              <div className="min-w-0">
                <h2 className="truncate text-base font-bold leading-tight">{active.shop_name}</h2>
                <Link href={`/shop/${active.shop_uid}`} className="text-sm leading-tight text-brand hover:underline">See shop</Link>
              </div>
            </header>
            <Conversation
              key={active.shop_uid}
              shopUid={active.shop_uid}
              customerUid={currentUserId}
              asShop={false}
              shopName={active.shop_name}
              emptyText={`Ask ${active.shop_name} about a product, a price or delivery.`}
              onSent={loadThreads}
            />
          </>
        ) : (
          <div className="m-auto flex flex-col items-center gap-2 p-8 text-center text-sm text-muted">
            <ChatMessages size={36} stroke={1.25} className="text-brand" />
            <p>Choose a shop to read and reply.</p>
          </div>
        )}
      </section>
    </div>
  );
}
