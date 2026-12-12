import { NextRequest, NextResponse } from "next/server";
import prisma from "@/database/prisma";
import { authMe } from "@/app/(authentication)/lib/authMe";
import { COMMENT_MAX, COMMENTS_PER_DAY, loadComments } from "@/lib/community";
import { sendNotification } from "@/lib/notify";
import { publish, postChannel } from "@/lib/realtime";
import { NEW_ACCOUNT_COMMENTS_PER_DAY, isNewAccount } from "@/lib/communityModeration";

type Params = { params: Promise<{ postUid: string }> };

// GET — the comments on a post, oldest first
export async function GET(_req: NextRequest, { params }: Params) {
  const { postUid } = await params;
  try {
    return NextResponse.json({ comments: await loadComments(postUid) });
  } catch (error) {
    console.error("Community comments GET error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// POST { body, parentUid? } — comment, or reply to a comment
export async function POST(req: NextRequest, { params }: Params) {
  if (req.headers.get("x-requested-with") !== "XMLHttpRequest") {
    return NextResponse.json({ error: "Security check failed." }, { status: 403 });
  }
  const { user } = await authMe();
  if (!user) return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  const { postUid } = await params;

  const input = await req.json().catch(() => ({}));
  const body = typeof input?.body === "string" ? input.body.trim() : "";
  if (!body) return NextResponse.json({ error: "Write something first" }, { status: 400 });
  if (body.length > COMMENT_MAX) return NextResponse.json({ error: "Keep the comment under 1000 characters" }, { status: 400 });

  try {
    const post = await prisma.communityPost.findFirst({
      where: { post_uid: postUid, status: "visible" },
      select: { post_uid: true, author_uid: true },
    });
    if (!post) return NextResponse.json({ error: "Post not found" }, { status: 404 });

    const [today, fresh] = await Promise.all([
      prisma.communityComment.count({
        where: { author_uid: user.uid, created_at: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
      }),
      isNewAccount(user.uid),
    ]);
    if (today >= (fresh ? NEW_ACCOUNT_COMMENTS_PER_DAY : COMMENTS_PER_DAY)) {
      return NextResponse.json({ error: "You've commented a lot today. Please try again tomorrow." }, { status: 429 });
    }

    // Replies stay one level deep: a reply to a reply joins the same thread
    let parent: { comment_uid: string; author_uid: string } | null = null;
    if (typeof input?.parentUid === "string" && input.parentUid) {
      const found = await prisma.communityComment.findFirst({
        where: { comment_uid: input.parentUid, post_uid: postUid, status: "visible" },
        select: { comment_uid: true, parent_uid: true, author_uid: true },
      });
      if (!found) return NextResponse.json({ error: "Comment not found" }, { status: 404 });
      parent = { comment_uid: found.parent_uid ?? found.comment_uid, author_uid: found.author_uid };
    }

    const commentUid = crypto.randomUUID();
    await prisma.$transaction([
      prisma.communityComment.create({
        data: { comment_uid: commentUid, post_uid: postUid, author_uid: user.uid, parent_uid: parent?.comment_uid ?? null, body },
      }),
      prisma.communityPost.update({ where: { post_uid: postUid }, data: { comment_count: { increment: 1 } } }),
    ]);

    const comment = (await loadComments(postUid)).find((c) => c.comment_uid === commentUid) ?? null;
    await publish(postChannel(postUid), "community:comment", comment);

    // Tell the post's author, and whoever was replied to
    const link = `/community/${postUid}`;
    const told = new Set<string>([user.uid]);
    if (parent && !told.has(parent.author_uid)) {
      told.add(parent.author_uid);
      await sendNotification({ userUid: parent.author_uid, type: "community", title: `${user.username} replied to you`, body: body.slice(0, 120), link });
    }
    if (!told.has(post.author_uid)) {
      await sendNotification({ userUid: post.author_uid, type: "community", title: `${user.username} commented on your post`, body: body.slice(0, 120), link });
    }

    return NextResponse.json({ success: true, comment });
  } catch (error) {
    console.error("Community comments POST error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
