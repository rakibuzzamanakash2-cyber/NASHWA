import { readEventKind } from "@/lib/events";
import { NextResponse } from "next/server";
import pool from "@/database/pool";
import { adminAuthMe } from "@/app/admin/lib/adminAuthMe";
import { isOurPhotoUrl } from "@/lib/inputRules";

export async function GET() {
  try {
    const { admin } = await adminAuthMe();
    if (!admin) {
      return NextResponse.json({ message: "Unauthorized admin access." }, { status: 401 });
    }

    const res = await pool.query(
      "SELECT * FROM campus_event ORDER BY created_at DESC"
    );
    return NextResponse.json({ success: true, events: res.rows });
  } catch (error) {
    console.error("Admin Events GET error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    if (request.headers.get("x-requested-with") !== "XMLHttpRequest") {
      return NextResponse.json({ message: "Security check failed." }, { status: 403 });
    }

    const { admin } = await adminAuthMe();
    if (!admin) {
      return NextResponse.json({ message: "Unauthorized admin access." }, { status: 401 });
    }

    const { title, description, image_url, venue, start_at, ends_at, university_uid, kind } = await request.json();

    if (image_url && !isOurPhotoUrl(image_url)) {
      return NextResponse.json({ message: "The photo was not uploaded. Try again." }, { status: 400 });
    }
    if (!title || !image_url || !venue || !start_at || !ends_at) {
      return NextResponse.json({ message: "Title, Banner Image, Venue, Start Time, and End Time are required." }, { status: 400 });
    }

    // Nashwa's own events can be at one institution, or for everyone
    let hostName: string | null = null;
    if (university_uid) {
      const inst = await pool.query(
        `SELECT university_name FROM partner_university WHERE university_uid = $1 AND status = 'approved'`,
        [String(university_uid)],
      );
      if (!inst.rows[0]) return NextResponse.json({ message: "Choose an institution from the list" }, { status: 400 });
      hostName = inst.rows[0].university_name;
    }

    const eventUid = crypto.randomUUID();

    await pool.query(
      `INSERT INTO campus_event (event_uid, admin_uid, title, description, image_url, venue, start_at, ends_at, created_at, university_uid, host_name, event_kind)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW(), $9, $10, $11)`,
      [eventUid, admin.admin_uid, title, description || null, image_url, venue, start_at, ends_at, university_uid || null, hostName, readEventKind(kind)]
    );

    return NextResponse.json({
      success: true,
      message: `Event "${title}" created successfully.`,
      event: {
        event_uid: eventUid,
        title,
        description,
        image_url,
        venue,
        start_at,
        ends_at,
      },
    });
  } catch (error) {
    console.error("Admin Events POST error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}

// PATCH hides an event from everyone, or shows it again
export async function PATCH(request: Request) {
  try {
    if (request.headers.get("x-requested-with") !== "XMLHttpRequest") {
      return NextResponse.json({ message: "Security check failed." }, { status: 403 });
    }

    const { admin } = await adminAuthMe();
    if (!admin) {
      return NextResponse.json({ message: "Unauthorized admin access." }, { status: 401 });
    }

    const { event_uid, is_active } = await request.json();
    if (!event_uid || typeof is_active !== "boolean") {
      return NextResponse.json({ message: "Missing required fields." }, { status: 400 });
    }

    const res = await pool.query("UPDATE campus_event SET is_active = $1 WHERE event_uid = $2", [is_active, event_uid]);
    if (res.rowCount === 0) {
      return NextResponse.json({ message: "Event not found." }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Admin Events PATCH error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
