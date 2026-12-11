import { NextRequest, NextResponse } from "next/server";
import pool from "@/database/pool";
import { authMe } from "@/app/(authentication)/lib/authMe";
import { checkInstitutionInput, institutionId } from "@/lib/institutionInput";

// GET — every approved institution, for lists and pickers
export async function GET() {
  try {
    const res = await pool.query(
      `SELECT university_uid, university_name, short_name, institution_type, city, logo_url, description
       FROM partner_university
       WHERE status = 'approved'
       ORDER BY university_name ASC`,
    );
    return NextResponse.json({ success: true, universities: res.rows });
  } catch (error) {
    console.error("Public Universities GET error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}

// How many additions one person can have waiting at a time
const MAX_WAITING = 3;

// POST { name, type, city, shortName? } — ask to add a missing institution.
// It shows once an admin approves it.
export async function POST(req: NextRequest) {
  if (req.headers.get("x-requested-with") !== "XMLHttpRequest") {
    return NextResponse.json({ error: "Security check failed." }, { status: 403 });
  }
  const { user } = await authMe();
  if (!user) return NextResponse.json({ error: "Please log in first." }, { status: 401 });

  try {
    const input = checkInstitutionInput(await req.json());
    if (typeof input === "string") return NextResponse.json({ error: input }, { status: 400 });

    const existing = await pool.query(
      "SELECT university_uid, status FROM partner_university WHERE lower(university_name) = lower($1)",
      [input.name],
    );
    if (existing.rows[0]?.status === "approved") {
      return NextResponse.json({ error: "This institution is already on the list." }, { status: 409 });
    }
    if (existing.rows[0]) {
      return NextResponse.json({ error: "Someone already asked to add it. An admin will check it soon." }, { status: 409 });
    }

    const waiting = await pool.query(
      "SELECT COUNT(*)::int AS n FROM partner_university WHERE requested_by = $1 AND status = 'pending'",
      [user.uid],
    );
    if (waiting.rows[0].n >= MAX_WAITING) {
      return NextResponse.json({ error: "You already have 3 requests waiting. Please wait for an admin to check them." }, { status: 429 });
    }

    const uid = institutionId(input.name);
    await pool.query(
      `INSERT INTO partner_university (university_uid, university_name, short_name, institution_type, city, status, requested_by)
       VALUES ($1, $2, $3, $4, $5, 'pending', $6)`,
      [uid, input.name, input.shortName, input.type, input.city, user.uid],
    );
    return NextResponse.json({ success: true, message: "Thanks! An admin will check it, and you'll be told when it's added." });
  } catch (error) {
    if ((error as { code?: string }).code === "23505") {
      return NextResponse.json({ error: "Someone already asked to add it. An admin will check it soon." }, { status: 409 });
    }
    console.error("Institution request error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
