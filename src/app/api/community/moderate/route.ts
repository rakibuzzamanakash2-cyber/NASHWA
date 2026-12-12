import { NextRequest, NextResponse } from "next/server";
import prisma from "@/database/prisma";
import { authMe } from "@/app/(authentication)/lib/authMe";
import { MOD_ACTIONS, moderate, moderatorOf, type ModAction } from "@/lib/communityModeration";

// POST { postUid, commentUid?, action, reason? } — a campus moderator looks
// after a post or comment on their own campus's board
export async function POST(req: NextRequest) {
  if (req.headers.get("x-requested-with") !== "XMLHttpRequest") {
    return NextResponse.json({ error: "Security check failed." }, { status: 403 });
  }
  const { user } = await authMe();
  if (!user) return NextResponse.json({ error: "Please log in first." }, { status: 401 });

  const input = await req.json().catch(() => ({}));
  const postUid = typeof input?.postUid === "string" ? input.postUid : "";
  const commentUid = typeof input?.commentUid === "string" && input.commentUid ? input.commentUid : null;
  const action = MOD_ACTIONS.includes(input?.action) ? (input.action as ModAction) : null;
  const reason = typeof input?.reason === "string" && input.reason.trim() ? input.reason.trim().slice(0, 200) : null;
  if (!postUid || !action) return NextResponse.json({ error: "Invalid request." }, { status: 400 });

  try {
    const [campus, post] = await Promise.all([
      moderatorOf(user.uid),
      prisma.communityPost.findUnique({ where: { post_uid: postUid }, select: { university_uid: true } }),
    ]);
    if (!post) return NextResponse.json({ error: "Post not found" }, { status: 404 });
    if (!campus || post.university_uid !== campus) {
      return NextResponse.json({ error: "Only this campus's moderators can do that" }, { status: 403 });
    }
    const done = await moderate({ postUid, commentUid, action, reason });
    if (!done) return NextResponse.json({ error: "Invalid action." }, { status: 400 });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Community moderate error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
