import { NextResponse } from "next/server";
import pool from "@/database/pool";
import { authMe } from "@/app/(authentication)/lib/authMe";
import { PAUSE_NOTE_MAX, readBackOn } from "@/lib/shopControls";

// POST — holiday mode. Body: { paused: boolean, note?: string, backOn?: "YYYY-MM-DD" }
export async function POST(request: Request) {
  if (request.headers.get("x-requested-with") !== "XMLHttpRequest") {
    return NextResponse.json({ error: "Security check failed." }, { status: 403 });
  }
  const { user, activeShopUid } = await authMe();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!activeShopUid) return NextResponse.json({ error: "Open your shop first" }, { status: 403 });

  let body: { paused?: unknown; note?: unknown; backOn?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (typeof body.paused !== "boolean") return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const note = typeof body.note === "string" ? body.note.trim() : "";
  if (note.length > PAUSE_NOTE_MAX) {
    return NextResponse.json({ error: "Keep the note under 200 characters" }, { status: 400 });
  }
  const backOn = readBackOn(body.backOn);
  if (!backOn.ok) return NextResponse.json({ error: "Pick a date from today to one year ahead" }, { status: 400 });

  try {
    const res = await pool.query(
      `UPDATE shop SET is_paused = $1, pause_note = $2, paused_until = $3
       WHERE shop_uid = $4 AND owner_uid = $5`,
      body.paused
        ? [true, note || null, backOn.date, activeShopUid, user.uid]
        : [false, null, null, activeShopUid, user.uid],
    );
    if (!res.rowCount) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("pause error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
