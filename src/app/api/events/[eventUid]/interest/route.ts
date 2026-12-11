import { NextResponse } from "next/server";
import prisma from "@/database/prisma";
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
    const ev = await prisma.campusEvent.findFirst({
      where: { event_uid: eventUid, is_active: true, ends_at: { gt: new Date() } },
      select: { event_uid: true },
    });
    if (!ev) return NextResponse.json({ error: "This event is over or no longer available" }, { status: 404 });

    const key = { event_uid: eventUid, user_uid: user.uid };
    if (going) {
      await prisma.eventInterest.upsert({ where: { event_uid_user_uid: key }, create: key, update: {} });
    } else {
      await prisma.eventInterest.deleteMany({ where: key });
    }
    const count = await prisma.eventInterest.count({ where: { event_uid: eventUid } });
    return NextResponse.json({ success: true, going, count });
  } catch (err) {
    console.error("event interest error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
