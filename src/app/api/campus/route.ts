import { NextRequest, NextResponse } from "next/server";
import { CAMPUS_COOKIE, findCampus } from "@/lib/campus";

const ONE_YEAR = 60 * 60 * 24 * 365;

// POST { universityUid } picks a campus; { universityUid: null } clears it
export async function POST(req: NextRequest) {
  if (req.headers.get("x-requested-with") !== "XMLHttpRequest") {
    return NextResponse.json({ error: "Security check failed." }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const uid = typeof body?.universityUid === "string" ? body.universityUid : null;

  if (!uid) {
    const res = NextResponse.json({ success: true, campus: null });
    res.cookies.delete(CAMPUS_COOKIE);
    return res;
  }

  const campus = await findCampus(uid);
  if (!campus) {
    return NextResponse.json({ error: "Institution not found" }, { status: 404 });
  }

  const res = NextResponse.json({ success: true, campus });
  res.cookies.set(CAMPUS_COOKIE, campus.university_uid, {
    path: "/",
    maxAge: ONE_YEAR,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
  });
  return res;
}
