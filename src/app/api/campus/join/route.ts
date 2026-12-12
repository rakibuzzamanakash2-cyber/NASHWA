import { NextRequest, NextResponse } from "next/server";
import { authMe } from "@/app/(authentication)/lib/authMe";
import { CAMPUS_COOKIE, findCampus } from "@/lib/campus";
import { joinCampus } from "@/lib/campusMember";

// POST { universityUid } — join a campus community (or move to another).
// It also becomes the campus the site starts from.
export async function POST(req: NextRequest) {
  if (req.headers.get("x-requested-with") !== "XMLHttpRequest") {
    return NextResponse.json({ error: "Security check failed." }, { status: 403 });
  }
  const { user } = await authMe();
  if (!user) return NextResponse.json({ error: "Please log in first." }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const campus = typeof body?.universityUid === "string" ? await findCampus(body.universityUid) : null;
  if (!campus) return NextResponse.json({ error: "Institution not found" }, { status: 404 });

  try {
    const verifyStatus = await joinCampus(user.uid, campus.university_uid);
    const res = NextResponse.json({ success: true, verifyStatus });
    res.cookies.set(CAMPUS_COOKIE, campus.university_uid, {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      httpOnly: true,
    });
    return res;
  } catch (error) {
    console.error("Join campus error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
