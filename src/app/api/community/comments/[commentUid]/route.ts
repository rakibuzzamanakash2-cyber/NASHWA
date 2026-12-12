import { NextRequest, NextResponse } from "next/server";
import prisma from "@/database/prisma";
import { authMe } from "@/app/(authentication)/lib/authMe";

// DELETE — the author removes their own comment (and its replies)
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ commentUid: string }> }) {
  if (req.headers.get("x-requested-with") !== "XMLHttpRequest") {
    return NextResponse.json({ error: "Security check failed." }, { status: 403 });
  }
  const { user } = await authMe();
  if (!user) return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  const { commentUid } = await params;

  try {
    const comment = await prisma.communityComment.findFirst({
      where: { comment_uid: commentUid, author_uid: user.uid },
      select: { post_uid: true },
    });
    if (!comment) return NextResponse.json({ error: "Comment not found" }, { status: 404 });
    await prisma.$transaction(async (tx) => {
      await tx.communityComment.delete({ where: { comment_uid: commentUid } });
      const count = await tx.communityComment.count({ where: { post_uid: comment.post_uid, status: "visible" } });
      await tx.communityPost.update({ where: { post_uid: comment.post_uid }, data: { comment_count: count } });
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Community comment DELETE error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
