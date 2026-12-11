"use client";

import Link from "next/link";
import { Bell, Box, Store, UserPlus } from "@mynaui/icons-react";
import { useLang, useServerText, useT } from "@/i18n/client";
import type { Dict } from "@/i18n/en";
import { dateLocale, type Lang } from "@/i18n/types";

export interface NotificationItem {
  notif_uid: string;
  type: string;
  title: string;
  body: string;
  link: string | null;
  is_read: boolean;
  created_at: string;
}

const ICONS: Record<string, typeof Bell> = { order: Box, order_update: Box, follow: UserPlus, shop_approved: Store };

function timeAgo(date: string, t: Dict, lang: Lang) {
  const minutes = Math.floor((Date.now() - new Date(date).getTime()) / 60000);
  if (minutes < 1) return t.time.justNow;
  if (minutes < 60) return t.time.minutes(minutes);
  if (minutes < 1440) return t.time.hours(Math.floor(minutes / 60));
  if (minutes < 10080) return t.time.days(Math.floor(minutes / 1440));
  return new Date(date).toLocaleDateString(dateLocale(lang), { day: "numeric", month: "short", year: "numeric" });
}

interface NotificationListProps {
  items: NotificationItem[];
  // The shop dashboard opens its own tabs instead of following the link
  onOpen?: (item: NotificationItem) => void;
}

export default function NotificationList({ items, onOpen }: NotificationListProps) {
  const t = useT();
  const st = useServerText();
  const lang = useLang();
  return (
    <ul className="card divide-y divide-line overflow-hidden">
      {items.map((item) => {
        const Icon = ICONS[item.type] ?? Bell;
        const look = `flex w-full items-start gap-3 px-4 py-3.5 text-left ${item.is_read ? "" : "bg-brand/5"}`;
        const content = (
          <>
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
              <Icon size={18} />
            </span>
            <span className="min-w-0 flex-1">
              <span className={`block text-sm leading-snug ${item.is_read ? "font-semibold" : "font-bold"}`}>{st(item.title)}</span>
              <span className="block text-sm text-muted wrap-break-word">{st(item.body)}</span>
            </span>
            <span className="shrink-0 text-xs text-muted" suppressHydrationWarning>{timeAgo(item.created_at, t, lang)}</span>
          </>
        );

        return (
          <li key={item.notif_uid}>
            {onOpen ? (
              <button type="button" onClick={() => onOpen(item)} className={`${look} !rounded-none cursor-pointer hover:bg-brand/10 transition-colors`}>
                {content}
              </button>
            ) : item.link ? (
              <Link href={item.link} className={`${look} hover:bg-brand/10 transition-colors`}>{content}</Link>
            ) : (
              <div className={look}>{content}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
