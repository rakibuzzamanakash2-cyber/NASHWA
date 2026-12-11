import Link from "next/link";
import { notFound } from "next/navigation";
import pool from "@/database/pool";
import { authMe } from "@/app/(authentication)/lib/authMe";
import { getLang, getT } from "@/i18n/server";
import { dateLocale } from "@/i18n/types";
import { shareMeta } from "@/lib/shareMeta";
import { siteUrl } from "@/lib/siteUrl";
import { eventPhase, googleCalendarUrl, mapsUrl, readEventKind } from "@/lib/events";
import PageShell, { EmptyState } from "@/components/PageShell";
import Photo from "@/components/Photo";
import EventCoverFallback from "@/components/EventCoverFallback";
import EventCountdown from "@/components/EventCountdown";
import ProductTile from "@/components/ProductTile";
import EventActions from "@/components/events/EventActions";
import { dhakaTime, EVENT_WHEN_FORMAT } from "@/components/events/eventTime";
import { ArrowLeft, Building, Calendar, Pin, Store } from "@mynaui/icons-react";

export const dynamic = "force-dynamic";

type Params = Promise<{ eventUid: string }>;

async function loadEvent(eventUid: string) {
  const res = await pool.query(
    `SELECT e.event_uid, e.title, e.description, e.image_url, e.venue, e.start_at, e.ends_at, e.event_kind,
            e.shop_uid, e.university_uid,
            COALESCE(pu.university_name, e.host_name) AS place, pu.short_name AS place_short,
            s.shop_name, s.profile_photo_url AS shop_photo
     FROM campus_event e
     LEFT JOIN partner_university pu ON pu.university_uid = e.university_uid
     LEFT JOIN shop s ON s.shop_uid = e.shop_uid
     WHERE e.event_uid = $1 AND e.is_active = TRUE AND (s.shop_uid IS NULL OR s.is_blocked = FALSE)`,
    [eventUid],
  ).catch(() => null);
  return res?.rows[0] ?? null;
}

export async function generateMetadata({ params }: { params: Params }) {
  const { eventUid } = await params;
  const [event, t, lang] = await Promise.all([loadEvent(eventUid), getT(), getLang()]);
  if (!event) return { title: `${t.events.notFound} - Nashwa` };
  return shareMeta({
    title: event.title,
    description: [event.venue, event.place].filter(Boolean).join(", "),
    path: `/feasts-events/${eventUid}`,
    lang,
    photo: event.image_url,
  });
}

export default async function EventPage({ params }: { params: Params }) {
  const { eventUid } = await params;
  const [event, t, lang, { user }] = await Promise.all([loadEvent(eventUid), getT(), getLang(), authMe()]);
  if (!event) notFound();
  const locale = dateLocale(lang);

  // The shops selling here and what they bring
  const [stallsRes, productsRes, goingRes] = await Promise.all([
    pool.query(
      `SELECT s.shop_uid, s.shop_name, s.profile_photo_url, COUNT(*)::int AS items
       FROM event_product ep
       JOIN product p ON p.product_uid = ep.product_uid AND p.status = 'active'
       JOIN shop s ON s.shop_uid = ep.shop_uid AND s.is_blocked = FALSE
       WHERE ep.event_uid = $1 AND ep.status = 'approved'
       GROUP BY s.shop_uid ORDER BY items DESC, s.shop_name`,
      [eventUid],
    ),
    pool.query(
      `SELECT p.product_uid, p.title, p.price, s.shop_name,
              (SELECT pi.image_url FROM product_image pi WHERE pi.product_uid = p.product_uid ORDER BY pi.position ASC, pi.id ASC LIMIT 1) AS image_url
       FROM event_product ep
       JOIN product p ON p.product_uid = ep.product_uid AND p.status = 'active'
       JOIN shop s ON s.shop_uid = ep.shop_uid AND s.is_blocked = FALSE
       WHERE ep.event_uid = $1 AND ep.status = 'approved'
       ORDER BY p.created_at DESC LIMIT 48`,
      [eventUid],
    ),
    pool.query(
      `SELECT COUNT(*)::int AS n, BOOL_OR(user_uid = $2) AS mine FROM event_interest WHERE event_uid = $1`,
      [eventUid, user?.uid ?? null],
    ),
  ]);
  const stalls = stallsRes.rows;
  const products = productsRes.rows;
  const going = { count: goingRes.rows[0].n as number, mine: !!goingRes.rows[0].mine };

  const start = new Date(event.start_at);
  const end = new Date(event.ends_at);
  const phase = eventPhase(start, end);
  const kind = readEventKind(event.event_kind);
  const pageUrl = siteUrl(`/feasts-events/${eventUid}`).toString();

  const sellHere = (
    <section className="card flex flex-col gap-2 p-4 text-sm">
      <h2 className="text-base font-bold">{t.events.sellHere}</h2>
      <p className="text-muted">{t.events.sellHereText}</p>
      <Link href="/shop/dashboard?tab=posts" className="font-semibold text-brand hover:underline">{t.events.sellHereLink}</Link>
    </section>
  );

  return (
    <PageShell
      title={event.title}
      text={t.events.kinds[kind]}
      action={
        <Link href="/feasts-events" className="inline-flex items-center gap-1.5 text-sm text-brand hover:underline">
          <ArrowLeft size={16} /> {t.events.allEvents}
        </Link>
      }
    >
      <div className="grid items-start gap-4 lg:grid-cols-[1fr_20rem]">
        <div className="flex min-w-0 flex-col gap-4">
          <div className="card overflow-hidden">
            <div className="cover-plain relative aspect-[5/2]">
              <Photo src={event.image_url} alt="" fill priority sizes="(max-width: 1024px) 100vw, 800px" className="object-cover" fallback={<EventCoverFallback />} />
              {phase === "live" && (
                <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-3 py-1.5 text-sm font-semibold leading-none text-white">
                  <span className="h-2 w-2 rounded-full bg-white" aria-hidden="true" /> {t.events.liveNow}
                </span>
              )}
            </div>
            {event.description && <p className="whitespace-pre-line p-4 text-sm md:p-5">{event.description}</p>}
          </div>

          <section className="flex flex-col gap-3">
            <h2 className="text-lg font-bold leading-tight">{t.events.stallsTitle(stalls.length)}</h2>
            {stalls.length === 0 ? (
              <EmptyState title={t.events.noStalls} text={phase === "past" ? undefined : t.events.noStallsText} />
            ) : (
              <ul className="grid gap-2 sm:grid-cols-2">
                {stalls.map((stall) => (
                  <li key={stall.shop_uid}>
                    <Link href={`/shop/${stall.shop_uid}`} className="card flex items-center gap-3 p-3 hover:border-brand">
                      <span className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand/10 text-lg font-bold text-brand">
                        <Photo src={stall.profile_photo_url} alt="" fill sizes="44px" className="object-cover" fallback={stall.shop_name[0]?.toUpperCase()} />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate font-semibold leading-tight">{stall.shop_name}</span>
                        <span className="block text-xs text-muted">{t.events.items(stall.items)}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {products.length > 0 && (
            <section className="flex flex-col gap-3">
              <h2 className="text-lg font-bold leading-tight">{t.events.onSale}</h2>
              <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 md:gap-4">
                {products.map((product) => <ProductTile key={product.product_uid} product={product} />)}
              </div>
            </section>
          )}

          {/* Phones: after the event itself, not above it */}
          {phase !== "past" && <div className="lg:hidden">{sellHere}</div>}
        </div>

        <aside className="order-first flex flex-col gap-4 lg:order-none">
          <section className="card flex flex-col gap-4 p-4 md:p-5">
            <ul className="flex flex-col gap-2.5 text-sm">
              <li className="flex items-start gap-2.5">
                <Calendar size={18} className="mt-0.5 shrink-0 text-brand" />
                <span>{t.lists.whenRange(dhakaTime(start, EVENT_WHEN_FORMAT, locale), dhakaTime(end, EVENT_WHEN_FORMAT, locale))}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Pin size={18} className="mt-0.5 shrink-0 text-brand" />
                <span>
                  {event.venue}
                  <a href={mapsUrl({ venue: event.venue, place: event.place })} target="_blank" rel="noopener noreferrer" className="ml-2 text-brand hover:underline">{t.events.map}</a>
                </span>
              </li>
              {event.place && (
                <li className="flex items-start gap-2.5">
                  <Building size={18} className="mt-0.5 shrink-0 text-brand" />
                  {event.university_uid ? (
                    <Link href={`/university/${event.university_uid}`} className="hover:text-brand hover:underline">{event.place}</Link>
                  ) : (
                    <span>{event.place}</span>
                  )}
                </li>
              )}
              {event.shop_uid && (
                <li className="flex items-start gap-2.5">
                  <Store size={18} className="mt-0.5 shrink-0 text-brand" />
                  <span>{t.lists.hostedBy} <Link href={`/shop/${event.shop_uid}`} className="font-semibold hover:text-brand">{event.shop_name}</Link></span>
                </li>
              )}
            </ul>

            {phase === "past" ? (
              <p className="rounded-lg bg-page px-3 py-2 text-sm font-semibold">{t.events.thisEnded}</p>
            ) : phase === "upcoming" ? (
              <p className="text-sm font-semibold text-brand">{t.events.startsOn(dhakaTime(start, EVENT_WHEN_FORMAT, locale))}</p>
            ) : (
              <EventCountdown endsAt={event.ends_at} />
            )}

            <EventActions
              eventUid={eventUid}
              title={event.title}
              over={phase === "past"}
              signedIn={!!user}
              initialGoing={going.mine}
              initialCount={going.count}
              googleUrl={googleCalendarUrl({ ...event, place: event.place }, pageUrl)}
            />
          </section>

          {phase !== "past" && <div className="hidden lg:block">{sellHere}</div>}
        </aside>
      </div>
    </PageShell>
  );
}
