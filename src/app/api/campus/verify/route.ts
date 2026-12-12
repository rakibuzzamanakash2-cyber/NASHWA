import { NextRequest, NextResponse } from "next/server";
import prisma from "@/database/prisma";
import { authMe } from "@/app/(authentication)/lib/authMe";
import { toDocumentRef } from "@/lib/privateDocuments";

// POST { studentId, document } — send your student ID card so an admin can
// mark you as a verified student at the campus you joined
export async function POST(req: NextRequest) {
  if (req.headers.get("x-requested-with") !== "XMLHttpRequest") {
    return NextResponse.json({ error: "Security check failed." }, { status: 403 });
  }
  const { user } = await authMe();
  if (!user) return NextResponse.json({ error: "Please log in first." }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const studentId = typeof body?.studentId === "string" ? body.studentId.trim() : "";
  if (!studentId || studentId.length > 100) {
    return NextResponse.json({ error: "Enter your student ID number" }, { status: 400 });
  }
  const cardRef = toDocumentRef(body?.document, "sid", user.uid);
  if (!cardRef) return NextResponse.json({ error: "Upload your student ID card again" }, { status: 400 });

  try {
    const member = await prisma.campusMember.findUnique({ where: { user_uid: user.uid } });
    if (!member) return NextResponse.json({ error: "Join a campus first" }, { status: 400 });
    if (member.verify_status === "verified") {
      return NextResponse.json({ error: "You're already a verified student" }, { status: 409 });
    }
    await prisma.campusMember.update({
      where: { user_uid: user.uid },
      data: { student_id: studentId, id_card_url: cardRef, verify_status: "pending", reject_note: null },
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Verify student error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
