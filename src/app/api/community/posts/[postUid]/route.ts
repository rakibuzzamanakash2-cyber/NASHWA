import { NextRequest, NextResponse } from "next/server";
import prisma from "@/database/prisma";
import { authMe } from "@/app/(authentication)/lib/authMe";

// DELETE — the author removes their own post
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ postUid: string }> }) {
  if (req.headers.get("x-requested-with") !== "XMLHttpRequest") {
    return NextResponse.json({ error: "Security check failed." }, { status: 403 });
  }
  const { user } = await authMe();
  if (!user) return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  const { postUid } = await params;
  try {
    const res = await prisma.communityPost.deleteMany({ where: { post_uid: postUid, author_uid: user.uid } });
    if (!res.count) return NextResponse.json({ error: "Post not found" }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Community DELETE error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
