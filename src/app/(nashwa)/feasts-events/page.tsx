import type { QueryResultRow } from "pg";
import Link from "next/link";
import Photo from "@/components/Photo";
import { shareMeta } from "@/lib/shareMeta";
import { getLang, getT } from "@/i18n/server";
import { dateLocale } from "@/i18n/types";
import EventCoverFallback from "@/components/EventCoverFallback";
import PageShell, { EmptyState } from "@/components/PageShell";
import pool from "@/database/pool";
import { Pin, Calendar } from "@mynaui/icons-react";
import EventCountdown from "@/components/EventCountdown";

const formatDateForGCal = (date: Date | string) => {
  const d = new Date(date);
  return d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
};

// The server may run in another time zone, so always show Dhaka time.
const formatDhaka = (date: Date, options: Intl.DateTimeFormatOptions, locale = "en-GB") =>
  date.toLocaleString(locale, { timeZone: "Asia/Dhaka", ...options });

const WHEN: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true };

export const dynamic = "force-dynamic";

// The tab title and the link preview, in the visitor's language
export async function generateMetadata() {
  const [t, lang] = await Promise.all([getT(), getLang()]);
  return shareMeta({ title: t.meta.feastsTitle, description: t.meta.feastsDescription, path: "/feasts-events", lang });
}

export default async function FeastsEventsPage() {
  const t = await getT();
  const locale = dateLocale(await getLang());
  let events: QueryResultRow[] = [];
  try {
    const eventsRes = await pool.query(
      `SELECT e.event_uid, e.shop_uid, e.title, e.description, e.image_url, COALESCE(e.host_name, s.shop_name, 'Nashwa') AS host_name, e.venue, e.start_at, e.ends_at,
              s.shop_name, s.profile_photo_url AS shop_avatar
       FROM campus_event e
       LEFT JOIN shop s ON s.shop_uid = e.shop_uid
       WHERE e.ends_at > NOW() AND e.is_active = TRUE
       ORDER BY e.start_at ASC`
    );

    events = eventsRes.rows;
  } catch (error) {
    console.error("Error fetching feasts and events:", error);
  }

  return (
    <PageShell
      title={t.lists.eventsTitle}
      text={t.lists.eventsText}
      action={
        <Link href="/shop/dashboard" className="px-4 py-2 rounded-lg border border-brand text-brand text-sm font-semibold hover:bg-brand hover:text-white transition-colors">
          {t.lists.hostEvent}
        </Link>
      }
    >
      {events.length === 0 ? (
        <EmptyState title={t.lists.noEvents} text={t.lists.noEventsText} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 md:gap-4">
          {events.map((event) => {
            const start = new Date(event.start_at);
            const end = new Date(event.ends_at);
            const gCalUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
              event.title,
            )}&dates=${formatDateForGCal(start)}/${formatDateForGCal(end)}&details=${encodeURIComponent(
              event.description || "",
            )}&location=${encodeURIComponent(`${event.venue}, ${event.host_name}`)}`;

            return (
              <article key={event.event_uid} className="card overflow-hidden flex flex-col">
                <div className="cover-plain relative h-44">
                  <Photo src={event.image_url} alt="" fill sizes="(max-width: 768px) 100vw, 400px" className="object-cover" fallback={<EventCoverFallback />} />
                  <p className="absolute left-3 bottom-3 rounded-lg bg-white px-3 py-1.5 text-center leading-none">
                    <span className="block text-2xl font-bold leading-none text-brand">{formatDhaka(start, { day: "numeric" }, locale)}</span>
                    <span className="block mt-0.5 text-xs font-semibold leading-none">{formatDhaka(start, { month: "short" }, locale)}</span>
                  </p>
                </div>

                <div className="p-4 flex-1 flex flex-col gap-3">
                  <div>
                    <h2 className="text-lg font-bold leading-tight">{event.title}</h2>
                    <p className="text-xs text-muted">
                      {t.lists.hostedBy}{" "}
                      {event.shop_uid ? (
                        <Link href={`/shop/${event.shop_uid}`} className="font-semibold text-[#1a1a1a] hover:text-brand">{event.shop_name}</Link>
                      ) : (
                        event.host_name
                      )}
                    </p>
                  </div>

                  {event.description && <p className="text-sm line-clamp-3">{event.description}</p>}

                  <ul className="flex flex-col gap-1 text-sm">
                    <li className="flex items-start gap-2">
                      <Pin size={16} className="mt-0.5 shrink-0 text-brand" /> {event.venue}
                    </li>
                    <li className="flex items-start gap-2">
                      <Calendar size={16} className="mt-0.5 shrink-0 text-brand" />
                      {t.lists.whenRange(formatDhaka(start, WHEN, locale), formatDhaka(end, WHEN, locale))}
                    </li>
                  </ul>

                  <div className="mt-auto flex flex-col gap-3">
                    <EventCountdown endsAt={event.ends_at} />
                    <div className="flex gap-2 text-sm font-semibold text-center leading-none">
                      <a href={gCalUrl} target="_blank" rel="noopener noreferrer" className="flex-1 px-3 py-2.5 rounded-lg border border-line hover:border-brand hover:text-brand transition-colors">
                        {t.lists.addToCalendar}
                      </a>
                      {event.shop_uid && (
                        <Link href={`/shop/${event.shop_uid}`} className="flex-1 px-3 py-2.5 rounded-lg bg-brand text-white hover:bg-brand-dark transition-colors">
                          {t.lists.visitShop}
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </PageShell>
  );
}
