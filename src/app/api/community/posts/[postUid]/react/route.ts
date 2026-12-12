import { NextRequest, NextResponse } from "next/server";
import prisma from "@/database/prisma";
import { authMe } from "@/app/(authentication)/lib/authMe";

// POST — mark a post helpful, or take it back
export async function POST(req: NextRequest, { params }: { params: Promise<{ postUid: string }> }) {
  if (req.headers.get("x-requested-with") !== "XMLHttpRequest") {
    return NextResponse.json({ error: "Security check failed." }, { status: 403 });
  }
  const { user } = await authMe();
  if (!user) return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  const { postUid } = await params;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const post = await tx.communityPost.findFirst({ where: { post_uid: postUid, status: "visible" }, select: { post_uid: true } });
      if (!post) return null;
      const removed = await tx.communityReaction.deleteMany({ where: { post_uid: postUid, user_uid: user.uid } });
      if (removed.count === 0) await tx.communityReaction.create({ data: { post_uid: postUid, user_uid: user.uid } });
      const count = await tx.communityReaction.count({ where: { post_uid: postUid } });
      await tx.communityPost.update({ where: { post_uid: postUid }, data: { reaction_count: count } });
      return { reacted: removed.count === 0, count };
    });
    if (!result) return NextResponse.json({ error: "Post not found" }, { status: 404 });
    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    console.error("Community react error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
