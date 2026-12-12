import { NextResponse } from "next/server";
import prisma from "@/database/prisma";
import { adminAuthMe } from "@/app/admin/lib/adminAuthMe";
import { MOD_ACTIONS, moderate, type ModAction } from "@/lib/communityModeration";

// POST { postUid, commentUid?, action, reason? } — an admin looks after any board
export async function POST(request: Request) {
  if (request.headers.get("x-requested-with") !== "XMLHttpRequest") {
    return NextResponse.json({ message: "Security check failed." }, { status: 403 });
  }
  const { admin } = await adminAuthMe();
  if (!admin) return NextResponse.json({ message: "Unauthorized admin access." }, { status: 401 });

  const input = await request.json().catch(() => ({}));
  const postUid = typeof input?.postUid === "string" ? input.postUid : "";
  const commentUid = typeof input?.commentUid === "string" && input.commentUid ? input.commentUid : null;
  const action = MOD_ACTIONS.includes(input?.action) ? (input.action as ModAction) : null;
  const reason = typeof input?.reason === "string" && input.reason.trim() ? input.reason.trim().slice(0, 200) : null;
  if (!postUid || !action) return NextResponse.json({ message: "Invalid action." }, { status: 400 });

  try {
    const exists = await prisma.communityPost.findUnique({ where: { post_uid: postUid }, select: { post_uid: true } });
    if (!exists) return NextResponse.json({ message: "Post not found" }, { status: 404 });
    const done = await moderate({ postUid, commentUid, action, reason });
    if (!done) return NextResponse.json({ message: "Invalid action." }, { status: 400 });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Admin community POST error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
