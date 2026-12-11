import { Suspense } from "react";
import Link from "next/link";
import { shareMeta } from "@/lib/shareMeta";
import { getLang, getT } from "@/i18n/server";
import { dateLocale } from "@/i18n/types";
import PageShell, { EmptyState } from "@/components/PageShell";
import pool from "@/database/pool";
import EventCard, { type EventListItem } from "@/components/events/EventCard";
import EventFilters from "@/components/events/EventFilters";
import { EVENT_KINDS, EVENT_WHEN, type EventWhen } from "@/lib/events";

export const dynamic = "force-dynamic";

// The tab title and the link preview, in the visitor's language
export async function generateMetadata() {
  const [t, lang] = await Promise.all([getT(), getLang()]);
  return shareMeta({ title: t.meta.feastsTitle, description: t.meta.feastsDescription, path: "/feasts-events", lang });
}

// Past events stay on the list this long, so people can see what happened
const PAST_DAYS = 90;

const WHEN_SQL: Record<EventWhen, string> = {
  now: "e.start_at <= NOW() AND e.ends_at > NOW()",
  upcoming: "e.start_at > NOW()",
  past: `e.ends_at <= NOW() AND e.ends_at > NOW() - INTERVAL '${PAST_DAYS} days'`,
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

export default async function FeastsEventsPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const [t, lang] = await Promise.all([getT(), getLang()]);
  const locale = dateLocale(lang);

  const kind = (EVENT_KINDS as readonly string[]).includes(one(sp.kind)) ? one(sp.kind) : "";
  const inst = one(sp.inst).slice(0, 60);
  const q = one(sp.q).trim().slice(0, 80);
  const askedWhen = one(sp.when) as EventWhen;

  // The filters other than "when": kind, institution and words
  const filters = `e.is_active = TRUE AND (s.shop_uid IS NULL OR s.is_blocked = FALSE)
    AND ($1 = '' OR e.event_kind = $1)
    AND ($2 = '' OR e.university_uid = $2)
    AND ($3 = '' OR e.title ILIKE '%' || $3 || '%' OR e.venue ILIKE '%' || $3 || '%'
         OR pu.university_name ILIKE '%' || $3 || '%' OR pu.short_name ILIKE '%' || $3 || '%')`;
  const args = [kind, inst, q.replace(/[%_\\]/g, (c) => `\\${c}`)];
  const from = `FROM campus_event e
    LEFT JOIN partner_university pu ON pu.university_uid = e.university_uid
    LEFT JOIN shop s ON s.shop_uid = e.shop_uid`;

  let events: EventListItem[] = [];
  let counts: Record<EventWhen, number> = { now: 0, upcoming: 0, past: 0 };
  let institutions: { university_uid: string; university_name: string; short_name: string | null }[] = [];
  let when: EventWhen = "now";

  try {
    const countRes = await pool.query(
      `SELECT COUNT(*) FILTER (WHERE ${WHEN_SQL.now})::int AS now,
              COUNT(*) FILTER (WHERE ${WHEN_SQL.upcoming})::int AS upcoming,
              COUNT(*) FILTER (WHERE ${WHEN_SQL.past})::int AS past
       ${from} WHERE ${filters}`,
      args,
    );
    counts = countRes.rows[0];
    // With nothing happening right now, open on what is coming up
    when = EVENT_WHEN.includes(askedWhen) ? askedWhen : counts.now > 0 || counts.upcoming === 0 ? "now" : "upcoming";

    const listRes = await pool.query(
      `SELECT e.event_uid, e.title, e.description, e.image_url, e.venue, e.start_at, e.ends_at, e.event_kind,
              COALESCE(pu.university_name, e.host_name, s.shop_name, 'Nashwa') AS place,
              (SELECT COUNT(DISTINCT ep.shop_uid)::int FROM event_product ep
                 JOIN product p ON p.product_uid = ep.product_uid AND p.status = 'active'
                 WHERE ep.event_uid = e.event_uid AND ep.status = 'approved') AS stall_count,
              (SELECT COUNT(*)::int FROM event_product ep
                 JOIN product p ON p.product_uid = ep.product_uid AND p.status = 'active'
                 WHERE ep.event_uid = e.event_uid AND ep.status = 'approved') AS product_count,
              (SELECT COUNT(*)::int FROM event_interest ei WHERE ei.event_uid = e.event_uid) AS going_count
       ${from}
       WHERE ${filters} AND ${WHEN_SQL[when]}
       ORDER BY ${when === "past" ? "e.ends_at DESC" : "e.start_at ASC"}
       LIMIT 60`,
      args,
    );
    events = listRes.rows;

    // Only institutions that have events to show
    const instRes = await pool.query(
      `SELECT DISTINCT pu.university_uid, pu.university_name, pu.short_name
       FROM campus_event e JOIN partner_university pu ON pu.university_uid = e.university_uid
       WHERE e.is_active = TRUE AND e.ends_at > NOW() - INTERVAL '${PAST_DAYS} days'
       ORDER BY pu.university_name`,
    );
    institutions = instRes.rows;
  } catch (error) {
    console.error("Error fetching feasts and events:", error);
  }

  const filtered = !!(kind || inst || q);

  return (
    <PageShell
      title={t.lists.eventsTitle}
      text={t.lists.eventsText}
      action={
        <Link href="/shop/dashboard?tab=events" className="px-4 py-2 rounded-lg border border-brand text-brand text-sm font-semibold hover:bg-brand hover:text-white transition-colors">
          {t.lists.hostEvent}
        </Link>
      }
    >
      <Suspense>
        <EventFilters when={when} counts={counts} institutions={institutions} />
      </Suspense>

      {events.length === 0 ? (
        filtered ? (
          <EmptyState title={t.events.noMatch} text={t.events.noMatchText}>
            <Link href="/feasts-events" className="text-sm font-semibold text-brand hover:underline">{t.events.clearFilters}</Link>
          </EmptyState>
        ) : (
          <EmptyState title={t.events.empty[when]} text={when === "past" ? undefined : t.lists.noEventsText} />
        )
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4 xl:grid-cols-3">
          {events.map((event) => <EventCard key={event.event_uid} event={event} t={t} locale={locale} />)}
        </div>
      )}
    </PageShell>
  );
}
