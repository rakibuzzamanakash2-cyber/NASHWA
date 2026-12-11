"use client";

import { useEffect, useState } from "react";
import { FIELD } from "@/components/Field";
import { useT } from "@/i18n/client";

export interface ListingType {
  type: "regular" | "preorder" | "event";
  eventUid: string;
}

interface CampusEvent {
  event_uid: string;
  title: string;
  venue: string;
  ends_at: string;
}

const CHOICES = [
  { type: "regular", label: "regular", hint: "regularHint" },
  { type: "preorder", label: "preorder", hint: "preorderHint" },
  { type: "event", label: "event", hint: "eventHint" },
] as const;

export default function ListingTypeField({
  value,
  onChange,
  allowEvent = true,
}: {
  value: ListingType;
  onChange: (value: ListingType) => void;
  allowEvent?: boolean;
}) {
  const t = useT();
  const [events, setEvents] = useState<CampusEvent[] | null>(null);
  const needsEvents = value.type === "event";

  useEffect(() => {
    if (!needsEvents) return;
    let active = true;
    fetch("/api/events")
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        const upcoming = (data.events || []).filter(
          (event: CampusEvent) => new Date(event.ends_at) > new Date(),
        );
        setEvents(upcoming);
      })
      .catch(() => active && setEvents([]));
    return () => {
      active = false;
    };
  }, [needsEvents]);

  return (
    <div className="flex flex-col gap-3">
      <div className={`grid grid-cols-1 gap-2 ${allowEvent ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
        {CHOICES.filter((choice) => allowEvent || choice.type !== "event").map((choice) => (
          <button
            key={choice.type}
            type="button"
            aria-pressed={value.type === choice.type}
            onClick={() => onChange({ type: choice.type, eventUid: "" })}
            className={`border px-3 py-2.5 text-left cursor-pointer transition-colors ${
              value.type === choice.type
                ? "border-brand bg-brand/5"
                : "border-line bg-white hover:border-brand"
            }`}
          >
            <span className="block text-sm font-semibold leading-snug">{t.listing[choice.label]}</span>
            <span className="block text-xs text-muted">{t.listing[choice.hint]}</span>
          </button>
        ))}
      </div>

      {value.type === "event" &&
        (events === null ? (
          <p className="text-sm text-muted">{t.dash.loadingEvents}</p>
        ) : events.length === 0 ? (
          <p className="text-sm text-muted">{t.dash.thereAreNoUpcoming}</p>
        ) : (
          <select
            required
            aria-label={t.dash.chooseEvent}
            value={value.eventUid}
            onChange={(e) => onChange({ type: "event", eventUid: e.target.value })}
            className={FIELD}
          >
            <option value="" disabled>{t.dash.chooseEvent}</option>
            {events.map((event) => (
              <option key={event.event_uid} value={event.event_uid}>
                {event.title} ({event.venue})
              </option>
            ))}
          </select>
        ))}
    </div>
  );
}
