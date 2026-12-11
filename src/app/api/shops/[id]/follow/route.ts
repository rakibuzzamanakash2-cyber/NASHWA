import { NextRequest, NextResponse } from "next/server";
import { publishToUser } from "@/lib/realtime";
import pool from "@/database/pool";
import { authMe } from "@/app/(authentication)/lib/authMe";
import { takeRequest } from "@/lib/rateLimit";

// POST — toggle follow
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user } = await authMe();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const shopRes = await pool.query(`SELECT owner_uid, shop_name FROM shop WHERE shop_uid = $1 AND status = 'approved'`, [id]);
    if (!shopRes.rows[0]) return NextResponse.json({ error: "Shop not found" }, { status: 404 });
    if (shopRes.rows[0].owner_uid === user.uid) {
      return NextResponse.json({ error: "You can't follow your own shop" }, { status: 400 });
    }
    // The count is worked out again each time, so it can't drift
    const recount = () =>
      pool.query(`UPDATE shop SET follower_count = (SELECT COUNT(*) FROM shop_follow WHERE shop_uid = $1) WHERE shop_uid = $1`, [id]);

    const removed = await pool.query(`DELETE FROM shop_follow WHERE shop_uid = $1 AND user_uid = $2`, [id, user.uid]);
    if (removed.rowCount! > 0) {
      await recount();
      return NextResponse.json({ following: false });
    } else {
      await pool.query(`INSERT INTO shop_follow (shop_uid, user_uid) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [id, user.uid]);
      await recount();

      // Tell the owner, but only once a day per follower, so following and
      // unfollowing again and again can't flood them with notifications
      if (takeRequest(`follow-notice:${user.uid}:${id}`, 1, 24 * 60)) {
        const notifUid = crypto.randomUUID();
        const userRes = await pool.query(`SELECT username FROM users WHERE uid = $1`, [user.uid]);
        const followerName = userRes.rows[0]?.username || "Someone";
        await pool.query(`
          INSERT INTO notification (notif_uid, user_uid, shop_uid, type, title, body, link)
          VALUES ($1, $2, $3, 'follow', $4, $5, $6)
        `, [notifUid, shopRes.rows[0].owner_uid, id, "New follower", `${followerName} started following your shop.`, `/shop/${id}`]);

        await publishToUser(shopRes.rows[0].owner_uid, "notification:new", { title: `${followerName} started following your shop`, unread: 1 });
      }

      return NextResponse.json({ following: true });
    }
  } catch (err) {
    console.error("Follow error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// GET — check follow status
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user } = await authMe();
  if (!user) return NextResponse.json({ following: false, follower_count: 0 });
  const r = await pool.query(`SELECT 1 FROM shop_follow WHERE shop_uid = $1 AND user_uid = $2`, [id, user.uid]);
  const shopR = await pool.query(`SELECT follower_count FROM shop WHERE shop_uid = $1`, [id]);
  return NextResponse.json({ following: r.rowCount! > 0, follower_count: shopR.rows[0]?.follower_count || 0 });
}
