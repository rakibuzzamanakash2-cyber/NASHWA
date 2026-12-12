import { NextRequest, NextResponse } from "next/server";
import prisma from "@/database/prisma";
import { authMe } from "@/app/(authentication)/lib/authMe";

// POST — leave your campus community. The picked campus stays as it is.
export async function POST(req: NextRequest) {
  if (req.headers.get("x-requested-with") !== "XMLHttpRequest") {
    return NextResponse.json({ error: "Security check failed." }, { status: 403 });
  }
  const { user } = await authMe();
  if (!user) return NextResponse.json({ error: "Please log in first." }, { status: 401 });

  try {
    await prisma.campusMember.deleteMany({ where: { user_uid: user.uid } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Leave campus error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
