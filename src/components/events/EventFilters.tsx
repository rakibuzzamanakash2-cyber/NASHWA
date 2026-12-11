"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search } from "@mynaui/icons-react";
import { useT } from "@/i18n/client";
import { EVENT_KINDS, EVENT_WHEN, type EventWhen } from "@/lib/events";

interface EventFiltersProps {
  when: EventWhen;
  counts: Record<EventWhen, number>;
  institutions: { university_uid: string; university_name: string; short_name: string | null }[];
}

const CHIP = "shrink-0 rounded-full border px-3.5 py-2 text-sm leading-none transition-colors";

// Tabs for when, a search box, the institution and the kind of event.
// Everything lives in the address, so a filtered list can be shared.
export default function EventFilters({ when, counts, institutions }: EventFiltersProps) {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const kind = params.get("kind") ?? "";
  const inst = params.get("inst") ?? "";

  const hrefWith = (change: Record<string, string>) => {
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(change)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    const text = next.toString();
    return text ? `${pathname}?${text}` : pathname;
  };

  return (
    <div className="flex flex-col gap-3">
      <nav aria-label={t.events.whenLabel} className="flex gap-1 overflow-x-auto border-b border-line">
        {EVENT_WHEN.map((w) => (
          <Link
            key={w}
            href={hrefWith({ when: w })}
            aria-current={when === w ? "page" : undefined}
            className={`-mb-px shrink-0 border-b-2 px-3 py-2.5 text-sm font-semibold ${when === w ? "border-brand text-brand" : "border-transparent text-muted hover:text-[#1a1a1a]"}`}
          >
            {t.events.when[w]} <span className="font-normal">{counts[w]}</span>
          </Link>
        ))}
      </nav>

      <div className="flex flex-wrap gap-2">
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            router.push(hrefWith({ q: q.trim() }));
          }}
          className="flex w-full min-w-0 items-center gap-2 rounded-lg border border-line bg-white px-3 py-2.5 focus-within:border-brand sm:w-auto sm:flex-1 md:max-w-sm"
        >
          <Search size={18} className="shrink-0 text-muted" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t.events.search}
            aria-label={t.events.search}
            className="w-full bg-transparent text-sm leading-tight outline-none"
          />
        </form>
        {institutions.length > 0 && (
          <select
            value={inst}
            aria-label={t.events.institution}
            onChange={(e) => router.push(hrefWith({ inst: e.target.value }))}
            className="min-w-0 max-w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm outline-none focus:border-brand sm:max-w-72"
          >
            <option value="">{t.events.allInstitutions}</option>
            {institutions.map((i) => (
              <option key={i.university_uid} value={i.university_uid}>{i.university_name}</option>
            ))}
          </select>
        )}
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1" role="list" aria-label={t.events.kindLabel}>
        {["", ...EVENT_KINDS].map((k) => (
          <Link
            key={k || "all"}
            role="listitem"
            href={hrefWith({ kind: k })}
            aria-current={kind === k ? "true" : undefined}
            className={`${CHIP} ${kind === k ? "border-brand bg-brand text-white" : "border-line bg-white hover:border-brand"}`}
          >
            {k ? t.events.kinds[k as (typeof EVENT_KINDS)[number]] : t.events.allKinds}
          </Link>
        ))}
      </div>
    </div>
  );
}
