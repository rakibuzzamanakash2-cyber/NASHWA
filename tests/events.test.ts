import { test } from "node:test";
import assert from "node:assert/strict";
import { eventIcs, eventPhase, googleCalendarUrl, readEventKind } from "../src/lib/events";

const ev = {
  event_uid: "e1",
  title: "Pitha Utsob, Winter; 2026",
  description: "Line one\nLine two",
  venue: "Auditorium lobby",
  place: "United International University",
  start_at: "2026-12-20T03:00:00Z",
  ends_at: "2026-12-20T11:00:00Z",
};

test("phase: upcoming, live, past", () => {
  const now = new Date("2026-12-20T05:00:00Z");
  assert.equal(eventPhase("2026-12-21T00:00:00Z", "2026-12-22T00:00:00Z", now), "upcoming");
  assert.equal(eventPhase(ev.start_at, ev.ends_at, now), "live");
  assert.equal(eventPhase("2026-12-01T00:00:00Z", "2026-12-02T00:00:00Z", now), "past");
});

test("kind: unknown kinds become other", () => {
  assert.equal(readEventKind("carnival"), "carnival");
  assert.equal(readEventKind("rave"), "other");
  assert.equal(readEventKind(undefined), "other");
});

test("calendar file: escaped text, UTC times, short lines", () => {
  const ics = eventIcs(ev, "https://nashwa.app/feasts-events/e1", new Date("2026-12-11T00:00:00Z"));
  assert.match(ics, /^BEGIN:VCALENDAR\r\n/);
  assert.match(ics, /DTSTART:20261220T030000Z\r\n/);
  assert.match(ics, /DTEND:20261220T110000Z\r\n/);
  assert.match(ics, /SUMMARY:Pitha Utsob\\, Winter\; 2026\r\n/);
  assert.match(ics, /DESCRIPTION:Line one\\nLine two/);
  for (const line of ics.split("\r\n")) assert.ok(line.length <= 75, `long line: ${line}`);
  assert.ok(ics.endsWith("END:VCALENDAR\r\n"));
});

test("google link carries the times and the place", () => {
  const url = new URL(googleCalendarUrl(ev, "https://nashwa.app/feasts-events/e1"));
  assert.equal(url.searchParams.get("dates"), "20261220T030000Z/20261220T110000Z");
  assert.equal(url.searchParams.get("location"), "Auditorium lobby, United International University");
});
