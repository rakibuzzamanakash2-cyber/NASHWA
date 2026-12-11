"use client";

import { useT } from "@/i18n/client";
import type { Dict } from "@/i18n/en";
import { dateLocale, type Lang } from "@/i18n/types";

interface AdminTabsProps<T extends string> {
  tabs: { id: T; label: string; count: number }[];
  value: T;
  onChange: (id: T) => void;
}

export default function AdminTabs<T extends string>({ tabs, value, onChange }: AdminTabsProps<T>) {
  return (
    <div className="flex gap-2 overflow-x-auto custom-scrollbar">
      {tabs.map(({ id, label, count }) => (
        <button
          key={id}
          type="button"
          aria-pressed={value === id}
          onClick={() => onChange(id)}
          className={`shrink-0 !rounded-full border px-3.5 py-2 text-sm leading-none cursor-pointer transition-colors ${
            value === id ? "border-brand bg-brand font-semibold text-white" : "border-line bg-white hover:border-brand hover:text-brand"
          }`}
        >
          {label} <span className={value === id ? "" : "text-muted"}>{count}</span>
        </button>
      ))}
    </div>
  );
}

const STATUS_LOOK: Record<string, string> = {
  approved: "bg-emerald-50 text-emerald-800",
  rejected: "bg-red-50 text-red-700",
  pending: "bg-amber-50 text-amber-800",
};

export function Status({ value }: { value: string }) {
  const t = useT();
  return (
    <span className={`w-fit shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold leading-none capitalize ${STATUS_LOOK[value] ?? "bg-page text-muted"}`}>
      {t.adminStatus[value as keyof Dict["adminStatus"]] ?? value}
    </span>
  );
}

const DATE: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka" };

export const adminDate = (date: string | Date, lang: Lang = "en") => new Date(date).toLocaleDateString(dateLocale(lang), DATE);
export const adminTime = (date: string | Date, lang: Lang = "en") =>
  new Date(date).toLocaleString(dateLocale(lang), { ...DATE, hour: "numeric", minute: "2-digit", hour12: true });
