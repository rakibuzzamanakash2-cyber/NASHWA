"use client";

import { dayLabel, isToday, timeLabel } from "./types";
import { useLang, useServerText } from "@/i18n/client";
import { PlainPhoto } from "@/components/Photo";

interface AvatarProps {
  name: string;
  url: string | null;
  size?: string;
}

export function ChatAvatar({ name, url, size = "h-11 w-11 text-lg" }: AvatarProps) {
  return (
    <span className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand/10 font-bold text-brand ${size}`}>
      <PlainPhoto src={url} alt="" className="h-full w-full object-cover" fallback={name[0]?.toUpperCase()} />
    </span>
  );
}

interface ThreadRowProps {
  name: string;
  avatar: string | null;
  text: string;
  time?: string;
  unread?: number;
  isActive?: boolean;
  onClick: () => void;
}

// One person in the list of conversations
export default function ThreadRow({ name, avatar, text, time, unread = 0, isActive, onClick }: ThreadRowProps) {
  const lang = useLang();
  // Photo and order-form messages are saved with an English word as their text
  const st = useServerText();
  const day = time ? dayLabel(time, lang) : "";
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={isActive ? "true" : undefined}
      className={`flex w-full items-center gap-3 !rounded-none px-4 py-3 text-left cursor-pointer transition-colors ${isActive ? "bg-brand/10" : "hover:bg-page"}`}
    >
      <ChatAvatar name={name} url={avatar} />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2">
          <span className="truncate text-sm font-semibold">{name}</span>
          {time && <span className="shrink-0 text-xs text-muted">{isToday(time) ? timeLabel(time, lang) : day}</span>}
        </span>
        <span className="flex items-center justify-between gap-2">
          <span className={`truncate text-sm ${unread > 0 ? "font-semibold" : "text-muted"}`}>{st(text)}</span>
          {unread > 0 && <span className="min-w-5 shrink-0 rounded-full bg-brand px-1.5 py-1 text-center text-xs font-bold leading-none text-white">{unread}</span>}
        </span>
      </span>
    </button>
  );
}
