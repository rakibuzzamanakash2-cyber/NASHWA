import { NextResponse } from "next/server";
import pool from "@/database/pool";
import { authMe } from "@/app/(authentication)/lib/authMe";
import { isOurPhotoUrl, tooLong } from "@/lib/inputRules";
import { readEventKind } from "@/lib/events";

// GET /api/events
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const shopUid = searchParams.get("shopUid");

    let eventsRes;
    if (shopUid) {
      eventsRes = await pool.query(
        `SELECT e.event_uid, e.shop_uid, e.title, e.description, e.image_url, e.host_name, e.venue, e.start_at, e.ends_at, e.created_at,
                e.event_kind, e.university_uid, s.shop_name,
                (SELECT COUNT(*)::int FROM event_product ep WHERE ep.event_uid = e.event_uid AND ep.status = 'approved') AS product_count,
                (SELECT COUNT(*)::int FROM event_product ep WHERE ep.event_uid = e.event_uid AND ep.status = 'pending') AS waiting_count,
                (SELECT COUNT(*)::int FROM event_interest ei WHERE ei.event_uid = e.event_uid) AS interested_count
         FROM campus_event e
         JOIN shop s ON s.shop_uid = e.shop_uid
         WHERE e.shop_uid = $1
         ORDER BY e.created_at DESC`,
        [shopUid]
      );
    } else {
      eventsRes = await pool.query(
        `SELECT e.event_uid, e.shop_uid, e.title, e.description, e.image_url, e.host_name, e.venue, e.start_at, e.ends_at, e.created_at,
                s.shop_name
         FROM campus_event e
         LEFT JOIN shop s ON s.shop_uid = e.shop_uid
         WHERE e.is_active = TRUE AND e.ends_at > NOW()
         ORDER BY e.start_at ASC`
      );
    }

    return NextResponse.json({ success: true, events: eventsRes.rows });
  } catch (error) {
    console.error("Events GET error:", error);
    return NextResponse.json({ message: "Failed to load events" }, { status: 500 });
  }
}

// POST /api/events
export async function POST(request: Request) {
  try {
    if (request.headers.get("x-requested-with") !== "XMLHttpRequest") {
      return NextResponse.json({ message: "Security check failed." }, { status: 403 });
    }

    const { shopUid, title, description, imageUrl, venue, startAt, endsAt, universityUid, kind } = await request.json();
    if (!shopUid || !title || !universityUid || !venue || !endsAt) {
      return NextResponse.json({ message: "Missing required fields" }, { status: 400 });
    }
    // The event is at one institution on the list; its name is kept as the host
    const instRes = await pool.query(
      `SELECT university_name FROM partner_university WHERE university_uid = $1 AND status = 'approved'`,
      [typeof universityUid === "string" ? universityUid : null],
    );
    if (!instRes.rows[0]) return NextResponse.json({ message: "Choose an institution from the list" }, { status: 400 });
    const hostName: string = instRes.rows[0].university_name;
    const lengthError = tooLong({
      "Event name": [title, 120],
      Description: [description, 1000],
      Place: [venue, 150],
    });
    if (lengthError) return NextResponse.json({ message: lengthError }, { status: 400 });
    if (imageUrl && !isOurPhotoUrl(imageUrl)) {
      return NextResponse.json({ message: "The photo was not uploaded. Try again." }, { status: 400 });
    }

    const start = startAt ? new Date(startAt) : new Date();
    const end = new Date(endsAt);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start || end <= new Date()) {
      return NextResponse.json({ message: "The event must end after it starts, and not in the past." }, { status: 400 });
    }

    const { user } = await authMe();
    if (!user) {
      return NextResponse.json({ message: "Please log in first." }, { status: 401 });
    }

    // Verify shop exists and that the user is the owner
    const shopRes = await pool.query(
      `SELECT owner_uid, status, is_blocked FROM shop WHERE shop_uid = $1 LIMIT 1`,
      [shopUid]
    );

    if (shopRes.rowCount === 0) {
      return NextResponse.json({ message: "Shop not found" }, { status: 404 });
    }

    if (shopRes.rows[0].owner_uid !== user.uid) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 403 });
    }
    // Only an open shop can host an event that everyone sees
    if (shopRes.rows[0].status !== "approved" || shopRes.rows[0].is_blocked) {
      return NextResponse.json({ message: "Your shop must be approved and not blocked to add events." }, { status: 403 });
    }

    const eventUid = crypto.randomUUID();
    await pool.query(
      `INSERT INTO campus_event (event_uid, shop_uid, title, description, image_url, host_name, venue, start_at, ends_at, university_uid, event_kind)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [eventUid, shopUid, title, description || null, imageUrl || null, hostName, venue, start, end, universityUid, readEventKind(kind)]
    );

    const insertedRes = await pool.query(
      `SELECT e.event_uid, e.shop_uid, e.title, e.description, e.image_url, e.host_name, e.venue, e.start_at, e.ends_at, e.created_at,
              s.shop_name
       FROM campus_event e
       JOIN shop s ON s.shop_uid = e.shop_uid
       WHERE e.event_uid = $1 LIMIT 1`,
      [eventUid]
    );

    return NextResponse.json({ success: true, event: insertedRes.rows[0] });
  } catch (error) {
    console.error("Events POST error:", error);
    return NextResponse.json({ message: "Failed to create event" }, { status: 500 });
  }
}

// DELETE /api/events
export async function DELETE(request: Request) {
  try {
    if (request.headers.get("x-requested-with") !== "XMLHttpRequest") {
      return NextResponse.json({ message: "Security check failed." }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const eventUid = searchParams.get("eventUid");
    if (!eventUid) {
      return NextResponse.json({ message: "eventUid is required" }, { status: 400 });
    }

    const { user } = await authMe();
    if (!user) {
      return NextResponse.json({ message: "Please log in first." }, { status: 401 });
    }

    // Fetch the event to check ownership via the shop table
    const eventRes = await pool.query(
      `SELECT e.shop_uid, s.owner_uid 
       FROM campus_event e
       JOIN shop s ON s.shop_uid = e.shop_uid
       WHERE e.event_uid = $1 LIMIT 1`,
      [eventUid]
    );

    if (eventRes.rowCount === 0) {
      return NextResponse.json({ message: "Event not found" }, { status: 404 });
    }

    if (eventRes.rows[0].owner_uid !== user.uid) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 403 });
    }

    await pool.query(`DELETE FROM campus_event WHERE event_uid = $1`, [eventUid]);

    return NextResponse.json({ success: true, message: "Event deleted successfully" });
  } catch (error) {
    console.error("Events DELETE error:", error);
    return NextResponse.json({ message: "Failed to delete event" }, { status: 500 });
  }
}
