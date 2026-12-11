// Shared rules for feasts, carnivals and other campus events.

export const EVENT_KINDS = ["food_feast", "pitha_utsob", "carnival", "fair", "cultural", "other"] as const;
export type EventKind = (typeof EVENT_KINDS)[number];

export function readEventKind(value: unknown): EventKind {
  return EVENT_KINDS.includes(value as EventKind) ? (value as EventKind) : "other";
}

export type EventPhase = "live" | "upcoming" | "past";

export function eventPhase(startAt: string | Date, endsAt: string | Date, now = new Date()): EventPhase {
  if (new Date(endsAt) <= now) return "past";
  if (new Date(startAt) <= now) return "live";
  return "upcoming";
}

export const EVENT_WHEN = ["now", "upcoming", "past"] as const;
export type EventWhen = (typeof EVENT_WHEN)[number];

// 20261220T093000Z
function calStamp(date: Date | string) {
  return new Date(date).toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
}

interface CalEvent {
  event_uid: string;
  title: string;
  description?: string | null;
  venue: string;
  place?: string | null;
  start_at: string | Date;
  ends_at: string | Date;
}

function where(event: CalEvent) {
  return [event.venue, event.place].filter(Boolean).join(", ");
}

export function googleCalendarUrl(event: CalEvent, pageUrl: string) {
  const details = [event.description, pageUrl].filter(Boolean).join("\n\n");
  return (
    "https://calendar.google.com/calendar/render?action=TEMPLATE" +
    `&text=${encodeURIComponent(event.title)}` +
    `&dates=${calStamp(event.start_at)}/${calStamp(event.ends_at)}` +
    `&details=${encodeURIComponent(details)}` +
    `&location=${encodeURIComponent(where(event))}`
  );
}

// Text inside an .ics line: escape the characters the format uses, fold long lines
function icsText(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\;");
}

function fold(line: string) {
  const out: string[] = [];
  let rest = line;
  while (rest.length > 74) {
    out.push(rest.slice(0, 74));
    rest = " " + rest.slice(74);
  }
  out.push(rest);
  return out.join("\r\n");
}

// A calendar file for phones and Outlook (Google has its own link)
export function eventIcs(event: CalEvent, pageUrl: string, now = new Date()) {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Nashwa//Events//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${event.event_uid}@nashwa`,
    `DTSTAMP:${calStamp(now)}`,
    `DTSTART:${calStamp(event.start_at)}`,
    `DTEND:${calStamp(event.ends_at)}`,
    `SUMMARY:${icsText(event.title)}`,
    `LOCATION:${icsText(where(event))}`,
    `DESCRIPTION:${icsText([event.description, pageUrl].filter(Boolean).join("\n\n"))}`,
    `URL:${pageUrl}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}

export function mapsUrl(event: { venue: string; place?: string | null }) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(where({ venue: event.venue, place: event.place } as CalEvent))}`;
}
