import { NextResponse } from "next/server";
import pool from "@/database/pool";
import { authMe } from "@/app/(authentication)/lib/authMe";

// POST — "I'm going" on or off. Body: { going: boolean }
export async function POST(request: Request, { params }: { params: Promise<{ eventUid: string }> }) {
  if (request.headers.get("x-requested-with") !== "XMLHttpRequest") {
    return NextResponse.json({ error: "Security check failed." }, { status: 403 });
  }
  const { user } = await authMe();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { eventUid } = await params;

  let going: unknown;
  try {
    ({ going } = await request.json());
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (typeof going !== "boolean") return NextResponse.json({ error: "Invalid request." }, { status: 400 });

  try {
    // Only an event that is showing and not over
    const ev = await pool.query(
      `SELECT 1 FROM campus_event WHERE event_uid = $1 AND is_active = TRUE AND ends_at > NOW()`,
      [eventUid],
    );
    if (!ev.rowCount) return NextResponse.json({ error: "This event is over or no longer available" }, { status: 404 });

    if (going) {
      await pool.query(
        `INSERT INTO event_interest (event_uid, user_uid) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
        [eventUid, user.uid],
      );
    } else {
      await pool.query(`DELETE FROM event_interest WHERE event_uid = $1 AND user_uid = $2`, [eventUid, user.uid]);
    }
    const count = await pool.query(`SELECT COUNT(*)::int AS n FROM event_interest WHERE event_uid = $1`, [eventUid]);
    return NextResponse.json({ success: true, going, count: count.rows[0].n });
  } catch (err) {
    console.error("event interest error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
