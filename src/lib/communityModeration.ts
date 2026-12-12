import prisma from "@/database/prisma";
import { sendNotification } from "@/lib/notify";

// Looking after the community boards. Campus moderators handle their own
// campus's board; Nashwa admins handle every board from the admin panel.

// This many reports from different people hide a post or comment until a
// moderator decides
export const REPORTS_TO_HIDE = 3;

// New accounts can post less, so a throwaway account can't flood a board
export const NEW_ACCOUNT_DAYS = 3;
export const NEW_ACCOUNT_POSTS_PER_DAY = 3;
export const NEW_ACCOUNT_COMMENTS_PER_DAY = 15;

export const REPORT_REASONS = ["spam", "rude", "scam", "not_allowed", "other"] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export const MOD_ACTIONS = ["pin", "unpin", "hide", "restore", "remove"] as const;
export type ModAction = (typeof MOD_ACTIONS)[number];

// The campus whose board this person moderates, if any
export async function moderatorOf(userUid: string | null | undefined): Promise<string | null> {
  if (!userUid) return null;
  const member = await prisma.campusMember.findUnique({
    where: { user_uid: userUid },
    select: { university_uid: true, role: true, verify_status: true },
  });
  return member?.role === "moderator" && member.verify_status === "verified" ? member.university_uid : null;
}

export async function isNewAccount(userUid: string): Promise<boolean> {
  const user = await prisma.user.findUnique({ where: { uid: userUid }, select: { created_at: true } });
  if (!user?.created_at) return false;
  return Date.now() - user.created_at.getTime() < NEW_ACCOUNT_DAYS * 24 * 60 * 60 * 1000;
}

// Saves a report. Returns "hidden" when this report hid the item.
export async function report(params: {
  reporterUid: string;
  postUid: string;
  commentUid: string | null;
  reason: string;
}): Promise<"saved" | "already" | "hidden"> {
  const { reporterUid, postUid, commentUid, reason } = params;
  const already = await prisma.communityReport.findFirst({
    where: { reporter_uid: reporterUid, post_uid: postUid, comment_uid: commentUid },
    select: { report_uid: true },
  });
  if (already) return "already";

  await prisma.communityReport.create({
    data: { report_uid: crypto.randomUUID(), reporter_uid: reporterUid, post_uid: postUid, comment_uid: commentUid, reason },
  });

  const open = await prisma.communityReport.count({
    where: { post_uid: postUid, comment_uid: commentUid, status: "pending" },
  });
  if (open < REPORTS_TO_HIDE) return "saved";

  if (commentUid) {
    const hid = await prisma.communityComment.updateMany({ where: { comment_uid: commentUid, status: "visible" }, data: { status: "hidden" } });
    if (hid.count) await recountComments(postUid);
  } else {
    await prisma.communityPost.updateMany({ where: { post_uid: postUid, status: "visible" }, data: { status: "hidden" } });
  }
  await tellModerators(postUid);
  return "hidden";
}

// The moderators of the post's campus hear that something was hidden
async function tellModerators(postUid: string) {
  const post = await prisma.communityPost.findUnique({ where: { post_uid: postUid }, select: { university_uid: true } });
  if (!post?.university_uid) return; // the all-Nashwa board is checked by admins
  const mods = await prisma.campusMember.findMany({
    where: { university_uid: post.university_uid, role: "moderator", verify_status: "verified" },
    select: { user_uid: true },
  });
  await Promise.all(mods.map((m) => sendNotification({
    userUid: m.user_uid,
    type: "community",
    title: "A post was hidden after reports",
    body: "Please check it and keep it or remove it.",
    link: "/community/moderate",
  })));
}

async function recountComments(postUid: string) {
  const count = await prisma.communityComment.count({ where: { post_uid: postUid, status: "visible" } });
  await prisma.communityPost.update({ where: { post_uid: postUid }, data: { comment_count: count } });
}

// Pin, hide, restore or remove a post, or hide / restore / remove a comment.
// Deciding answers every open report on it.
export async function moderate(params: {
  postUid: string;
  commentUid: string | null;
  action: ModAction;
  reason: string | null;
}): Promise<boolean> {
  const { postUid, commentUid, action, reason } = params;

  if (commentUid) {
    if (action === "pin" || action === "unpin") return false;
    const status = action === "restore" ? "visible" : action === "hide" ? "hidden" : "removed";
    const comment = await prisma.communityComment.findFirst({
      where: { comment_uid: commentUid, post_uid: postUid },
      select: { author_uid: true, body: true },
    });
    if (!comment) return false;
    await prisma.communityComment.update({
      where: { comment_uid: commentUid },
      data: { status, removed_reason: action === "remove" ? reason : null },
    });
    if (action !== "hide") {
      await prisma.communityReport.updateMany({ where: { comment_uid: commentUid, status: "pending" }, data: { status: "resolved" } });
    }
    await recountComments(postUid);
    if (action === "remove") await tellRemoved(comment.author_uid, postUid, reason, true);
    return true;
  }

  const post = await prisma.communityPost.findUnique({ where: { post_uid: postUid }, select: { author_uid: true } });
  if (!post) return false;
  if (action === "pin" || action === "unpin") {
    await prisma.communityPost.update({ where: { post_uid: postUid }, data: { is_pinned: action === "pin" } });
    return true;
  }
  const status = action === "restore" ? "visible" : action === "hide" ? "hidden" : "removed";
  await prisma.communityPost.update({
    where: { post_uid: postUid },
    data: { status, removed_reason: action === "remove" ? reason : null, ...(action !== "restore" ? { is_pinned: false } : {}) },
  });
  if (action !== "hide") {
    await prisma.communityReport.updateMany({ where: { post_uid: postUid, comment_uid: null, status: "pending" }, data: { status: "resolved" } });
  }
  if (action === "remove") await tellRemoved(post.author_uid, postUid, reason, false);
  return true;
}

async function tellRemoved(userUid: string, postUid: string, reason: string | null, isComment: boolean) {
  await sendNotification({
    userUid,
    type: "community",
    title: isComment ? "Your comment was removed" : "Your post was removed",
    body: reason || "It didn't follow the community rules.",
    link: isComment ? `/community/${postUid}` : "/community/rules",
  });
}

export interface QueueItem {
  post_uid: string;
  comment_uid: string | null;
  body: string;
  status: string;
  author_name: string;
  campus_name: string | null;
  university_uid: string | null;
  created_at: string;
  open_reports: number;
  reasons: string[];
}

// Hidden or reported posts and comments: one campus, or every board (admins)
export async function moderationQueue(board: string | "all"): Promise<QueueItem[]> {
  const where = board === "all" ? {} : { university_uid: board };
  const [posts, comments] = await Promise.all([
    prisma.communityPost.findMany({
      where: {
        ...where,
        OR: [{ status: "hidden" }, { status: "visible", reports: { some: { status: "pending", comment_uid: null } } }],
      },
      orderBy: { created_at: "desc" },
      take: 100,
      select: {
        post_uid: true, body: true, status: true, created_at: true, university_uid: true,
        author: { select: { username: true } },
        university: { select: { short_name: true, university_name: true } },
        reports: { where: { status: "pending", comment_uid: null }, select: { reason: true } },
      },
    }),
    prisma.communityComment.findMany({
      where: {
        post: where,
        OR: [{ status: "hidden" }, { status: "visible", reports: { some: { status: "pending" } } }],
      },
      orderBy: { created_at: "desc" },
      take: 100,
      select: {
        comment_uid: true, post_uid: true, body: true, status: true, created_at: true,
        author: { select: { username: true } },
        post: { select: { university_uid: true, university: { select: { short_name: true, university_name: true } } } },
        reports: { where: { status: "pending" }, select: { reason: true } },
      },
    }),
  ]);

  const items: QueueItem[] = [
    ...posts.map((p) => ({
      post_uid: p.post_uid,
      comment_uid: null,
      body: p.body,
      status: p.status,
      author_name: p.author.username,
      campus_name: p.university ? p.university.short_name || p.university.university_name : null,
      university_uid: p.university_uid,
      created_at: (p.created_at ?? new Date()).toISOString(),
      open_reports: p.reports.length,
      reasons: p.reports.map((r) => r.reason),
    })),
    ...comments.map((c) => ({
      post_uid: c.post_uid,
      comment_uid: c.comment_uid,
      body: c.body,
      status: c.status,
      author_name: c.author.username,
      campus_name: c.post.university ? c.post.university.short_name || c.post.university.university_name : null,
      university_uid: c.post.university_uid,
      created_at: (c.created_at ?? new Date()).toISOString(),
      open_reports: c.reports.length,
      reasons: c.reports.map((r) => r.reason),
    })),
  ];
  // hidden first, then the most reported
  return items.sort((a, b) => Number(b.status === "hidden") - Number(a.status === "hidden") || b.open_reports - a.open_reports);
}

export async function queueCount(board: string | "all"): Promise<number> {
  return (await moderationQueue(board)).length;
}
