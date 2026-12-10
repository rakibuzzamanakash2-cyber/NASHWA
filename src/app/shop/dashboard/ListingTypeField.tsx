"use client";

import { useEffect, useState } from "react";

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
  { type: "regular", label: "Regular", hint: "Ready to sell now" },
  { type: "preorder", label: "Pre-order", hint: "Made after the customer orders" },
  { type: "event", label: "For an event", hint: "An admin checks it first" },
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
      <p className="text-2xs font-bold text-brand">Listing type</p>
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
            <span className="block text-xs font-bold text-[#1a1a1a]">{choice.label}</span>
            <span className="block text-2xs text-muted mt-0.5">{choice.hint}</span>
          </button>
        ))}
      </div>

      {value.type === "event" &&
        (events === null ? (
          <p className="text-xs text-muted">Loading events...</p>
        ) : events.length === 0 ? (
          <p className="text-xs text-muted">There are no upcoming events right now.</p>
        ) : (
          <select
            required
            aria-label="Choose an event"
            value={value.eventUid}
            onChange={(e) => onChange({ type: "event", eventUid: e.target.value })}
            className="w-full border border-line bg-white px-3 py-2 text-xs outline-none focus:border-brand rounded-lg"
          >
            <option value="" disabled>Choose an event</option>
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
