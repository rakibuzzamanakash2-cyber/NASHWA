import { NextRequest, NextResponse } from "next/server";
import prisma from "@/database/prisma";
import { authMe } from "@/app/(authentication)/lib/authMe";
import { REPORT_REASONS, report, type ReportReason } from "@/lib/communityModeration";

// POST { postUid, commentUid?, reason, details? } — report a post or comment
export async function POST(req: NextRequest) {
  if (req.headers.get("x-requested-with") !== "XMLHttpRequest") {
    return NextResponse.json({ error: "Security check failed." }, { status: 403 });
  }
  const { user } = await authMe();
  if (!user) return NextResponse.json({ error: "Please log in first." }, { status: 401 });

  const input = await req.json().catch(() => ({}));
  const postUid = typeof input?.postUid === "string" ? input.postUid : "";
  const commentUid = typeof input?.commentUid === "string" && input.commentUid ? input.commentUid : null;
  const code = REPORT_REASONS.includes(input?.reason) ? (input.reason as ReportReason) : null;
  const details = typeof input?.details === "string" ? input.details.trim().slice(0, 250) : "";
  if (!postUid || !code) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  if (code === "other" && !details) return NextResponse.json({ error: "Tell us what's wrong" }, { status: 400 });

  try {
    const item = commentUid
      ? await prisma.communityComment.findFirst({ where: { comment_uid: commentUid, post_uid: postUid, status: "visible" }, select: { author_uid: true } })
      : await prisma.communityPost.findFirst({ where: { post_uid: postUid, status: "visible" }, select: { author_uid: true } });
    if (!item) return NextResponse.json({ error: commentUid ? "Comment not found" : "Post not found" }, { status: 404 });
    if (item.author_uid === user.uid) return NextResponse.json({ error: "You can't report your own post" }, { status: 400 });

    const result = await report({
      reporterUid: user.uid,
      postUid,
      commentUid,
      reason: details ? `${code}: ${details}` : code,
    });
    if (result === "already") return NextResponse.json({ error: "You already reported this" }, { status: 409 });
    return NextResponse.json({ success: true, hidden: result === "hidden" });
  } catch (error) {
    console.error("Community report error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
