import { NextResponse } from "next/server";
import prisma from "@/database/prisma";
import { adminAuthMe } from "@/app/admin/lib/adminAuthMe";
import { sendNotification } from "@/lib/notify";

// POST { userUid, action: "approve" | "reject", note? } — answer a student ID check
export async function POST(request: Request) {
  if (request.headers.get("x-requested-with") !== "XMLHttpRequest") {
    return NextResponse.json({ message: "Security check failed." }, { status: 403 });
  }
  const { admin } = await adminAuthMe();
  if (!admin) return NextResponse.json({ message: "Unauthorized admin access." }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const userUid = typeof body?.userUid === "string" ? body.userUid : "";
  const action = body?.action;
  const note = typeof body?.note === "string" ? body.note.trim().slice(0, 200) : "";
  if (!userUid || !["approve", "reject", "make_moderator", "remove_moderator"].includes(action)) {
    return NextResponse.json({ message: "Invalid action." }, { status: 400 });
  }

  try {
    // Campus moderators: only verified students can look after a campus board
    if (action === "make_moderator" || action === "remove_moderator") {
      const making = action === "make_moderator";
      const changed = await prisma.campusMember.updateMany({
        where: { user_uid: userUid, ...(making ? { verify_status: "verified" } : {}) },
        data: { role: making ? "moderator" : "member" },
      });
      if (!changed.count) {
        return NextResponse.json({ message: "Only verified students can be moderators." }, { status: 400 });
      }
      if (making) {
        const member = await prisma.campusMember.findUnique({ where: { user_uid: userUid }, select: { university_uid: true } });
        await sendNotification({
          userUid,
          type: "campus",
          title: "You're now a campus moderator",
          body: "You can pin, hide and remove posts on your campus board. Thank you for helping.",
          link: member ? `/university/${member.university_uid}?tab=board` : null,
        });
      }
      return NextResponse.json({ success: true });
    }

    const updated = await prisma.campusMember.updateMany({
      where: { user_uid: userUid, verify_status: "pending" },
      data: action === "approve"
        ? { verify_status: "verified", verified_at: new Date(), reject_note: null }
        : { verify_status: "rejected", verified_at: null, reject_note: note || null },
    });
    if (updated.count === 0) {
      return NextResponse.json({ message: "This request was already answered." }, { status: 409 });
    }

    const member = await prisma.campusMember.findUnique({
      where: { user_uid: userUid },
      select: { university_uid: true, university: { select: { university_name: true } } },
    });
    const place = member?.university.university_name ?? "";
    await sendNotification({
      userUid,
      type: "campus",
      title: action === "approve" ? "You're a verified student" : "Student check not accepted",
      body: action === "approve"
        ? `You now have the verified student badge at ${place}.`
        : note || "Please send a clearer photo of your student ID card.",
      link: member ? `/university/${member.university_uid}` : null,
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Admin students POST error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
