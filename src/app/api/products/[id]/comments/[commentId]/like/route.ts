import { NextRequest, NextResponse } from "next/server";
import pool from "@/database/pool";
import { authMe } from "@/app/(authentication)/lib/authMe";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string; commentId: string }> }) {
  const { commentId } = await params;
  const { user } = await authMe();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    // Remove the like if there is one, otherwise add it. The count is then
    // worked out again, so quick double clicks can't push it off.
    const removed = await pool.query(`DELETE FROM comment_reaction WHERE comment_uid = $1 AND user_uid = $2`, [commentId, user.uid]);
    const liked = removed.rowCount === 0;
    if (liked) {
      const comment = await pool.query(`SELECT 1 FROM product_comment WHERE comment_uid = $1`, [commentId]);
      if (comment.rowCount === 0) return NextResponse.json({ error: "Comment not found" }, { status: 404 });
      await pool.query(`INSERT INTO comment_reaction (comment_uid, user_uid) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [commentId, user.uid]);
    }
    await pool.query(
      `UPDATE product_comment SET like_count = (SELECT COUNT(*) FROM comment_reaction WHERE comment_uid = $1) WHERE comment_uid = $1`,
      [commentId]
    );
    return NextResponse.json({ liked });
  } catch (err) {
    console.error("Comment like error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
