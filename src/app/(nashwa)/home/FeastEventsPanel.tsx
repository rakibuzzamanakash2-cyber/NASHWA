import Link from "next/link";
import Photo from "@/components/Photo";
import { getLang, getT } from "@/i18n/server";
import { dateLocale } from "@/i18n/types";

interface Event {
  event_uid: string;
  title: string;
  description: string | null;
  image_url: string | null;
  venue: string;
  start_at: string;
  ends_at: string;
}

export default async function FeastEventsPanel({ events }: { events: Event[] }) {
  const t = await getT();
  const locale = dateLocale(await getLang());
  return (
    <div className="card flex flex-col min-h-0 max-h-full overflow-hidden">
      <div className="px-3.5 py-3 border-b border-line flex justify-between items-center text-sm leading-none">
        <h2 className="font-semibold">{t.panel.events}</h2>
        <Link href="/feasts-events" className="text-brand hover:underline">{t.panel.seeAll}</Link>
      </div>

      {/* Events List */}
      <div className="flex flex-col overflow-y-auto custom-scrollbar divide-y divide-line">
        {events.length === 0 ? (
          <div className="px-4 py-6 text-center">
            <p className="text-sm font-semibold">{t.panel.noEvents}</p>
            <p className="mt-1 text-xs text-muted">{t.panel.noEventsText}</p>
            <Link href="/shop/dashboard?tab=events" className="mt-2 inline-block text-xs font-semibold text-brand hover:underline">
              {t.panel.hostEvent}
            </Link>
          </div>
        ) : (
          events.map((event) => {
            const start = new Date(event.start_at);
            const day = start.toLocaleDateString(locale, { day: "numeric", timeZone: "Asia/Dhaka" });
            const month = start.toLocaleDateString(locale, { month: "short", timeZone: "Asia/Dhaka" });
            return (
              <Link
                key={event.event_uid}
                href={`/feasts-events/${event.event_uid}`}
                className="flex gap-3 px-3.5 py-3 hover:bg-page"
              >
                {/* Date Block */}
                <div className="shrink-0 w-12 flex flex-col items-center justify-center bg-[#fdf0ef] py-2 px-1 rounded-lg border border-line h-fit">
                  <span className="text-2xs text-brand font-semibold leading-none">{month}</span>
                  <span className="text-xl font-bold text-brand leading-none mt-0.5">{day}</span>
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0">
                  <p className="text-base font-semibold truncate leading-tight" title={event.title}>
                    {event.title}
                  </p>
                  <p className="text-xs text-muted truncate">{event.venue}</p>
                  {event.description && (
                    <p className="text-xs mt-1 line-clamp-2">
                      {event.description}
                    </p>
                  )}
                </div>

                {/* Event Image */}
                {event.image_url && (
                  <div className="shrink-0 w-11 h-11 overflow-hidden rounded border border-line bg-[#f4f4f4] relative">
                    <Photo src={event.image_url} alt={event.title} fill sizes="44px" className="object-cover" />
                  </div>
                )}
              </Link>
            );
          })
        )}
      </div>
    </div>
  );
}
