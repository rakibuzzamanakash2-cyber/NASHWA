import pool from "@/database/pool";
import { eventIcs } from "@/lib/events";
import { siteUrl } from "@/lib/siteUrl";

// GET — the event as a calendar file, for phones and Outlook
export async function GET(_request: Request, { params }: { params: Promise<{ eventUid: string }> }) {
  const { eventUid } = await params;
  const res = await pool.query(
    `SELECT e.event_uid, e.title, e.description, e.venue, e.start_at, e.ends_at,
            COALESCE(pu.university_name, e.host_name) AS place
     FROM campus_event e
     LEFT JOIN partner_university pu ON pu.university_uid = e.university_uid
     WHERE e.event_uid = $1 AND e.is_active = TRUE`,
    [eventUid],
  ).catch(() => null);
  const event = res?.rows[0];
  if (!event) return new Response("Not found", { status: 404 });

  return new Response(eventIcs(event, siteUrl(`/feasts-events/${event.event_uid}`).toString()), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="nashwa-event.ics"`,
    },
  });
}
