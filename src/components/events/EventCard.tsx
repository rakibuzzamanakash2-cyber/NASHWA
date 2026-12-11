import Link from "next/link";
import Photo from "@/components/Photo";
import EventCoverFallback from "@/components/EventCoverFallback";
import { Calendar, Pin, Store, UsersGroup } from "@mynaui/icons-react";
import type { Dict } from "@/i18n/en";
import { eventPhase, readEventKind } from "@/lib/events";
import { dhakaTime, EVENT_WHEN_FORMAT } from "./eventTime";

export interface EventListItem {
  event_uid: string;
  title: string;
  description: string | null;
  image_url: string | null;
  venue: string;
  place: string;
  start_at: string | Date;
  ends_at: string | Date;
  event_kind: string;
  stall_count: number;
  product_count: number;
  going_count: number;
}

// One event in a list. The whole card opens the event page.
export default function EventCard({ event, t, locale }: { event: EventListItem; t: Dict; locale: string }) {
  const start = new Date(event.start_at);
  const end = new Date(event.ends_at);
  const phase = eventPhase(start, end);
  const kind = readEventKind(event.event_kind);

  return (
    <Link href={`/feasts-events/${event.event_uid}`} className="card group flex flex-col overflow-hidden hover:border-brand transition-colors">
      <div className="cover-plain relative h-40">
        <Photo src={event.image_url} alt="" fill sizes="(max-width: 768px) 100vw, 400px" className="object-cover" fallback={<EventCoverFallback />} />
        <p className="absolute left-3 bottom-3 rounded-lg bg-white px-3 py-1.5 text-center leading-none">
          <span className="block text-2xl font-bold leading-none text-brand">{dhakaTime(start, { day: "numeric" }, locale)}</span>
          <span className="mt-0.5 block text-xs font-semibold leading-none">{dhakaTime(start, { month: "short" }, locale)}</span>
        </p>
        {phase === "live" && (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-2.5 py-1 text-xs font-semibold leading-none text-white">
            <span className="h-1.5 w-1.5 rounded-full bg-white" aria-hidden="true" /> {t.events.liveNow}
          </span>
        )}
        {phase === "past" && (
          <span className="absolute right-3 top-3 rounded-full bg-[#1a1a1a]/75 px-2.5 py-1 text-xs font-semibold leading-none text-white">{t.events.ended}</span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <div>
          <p className="text-xs font-semibold text-brand">{t.events.kinds[kind]}</p>
          <h2 className="text-lg font-bold leading-tight group-hover:text-brand">{event.title}</h2>
        </div>

        <ul className="flex flex-col gap-1 text-sm">
          <li className="flex items-start gap-2">
            <Pin size={16} className="mt-0.5 shrink-0 text-brand" />
            <span className="min-w-0">{event.venue}, <span className="text-muted">{event.place}</span></span>
          </li>
          <li className="flex items-start gap-2">
            <Calendar size={16} className="mt-0.5 shrink-0 text-brand" />
            {t.lists.whenRange(dhakaTime(start, EVENT_WHEN_FORMAT, locale), dhakaTime(end, EVENT_WHEN_FORMAT, locale))}
          </li>
        </ul>

        <p className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-1 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5"><Store size={15} /> {t.events.stalls(event.stall_count)}</span>
          <span>{t.events.items(event.product_count)}</span>
          {event.going_count > 0 && <span className="inline-flex items-center gap-1.5"><UsersGroup size={15} /> {t.events.going(event.going_count)}</span>}
        </p>
      </div>
    </Link>
  );
}
