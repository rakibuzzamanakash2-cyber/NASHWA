import { NextRequest, NextResponse } from "next/server";
import { publish, productChannel } from "@/lib/realtime";
import pool from "@/database/pool";
import { authMe } from "@/app/(authentication)/lib/authMe";

// GET — fetch reactions count and whether user has reacted
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user } = await authMe();
  try {
    const countRes = await pool.query(`SELECT COUNT(*) FROM product_reaction WHERE product_uid = $1`, [id]);
    const count = parseInt(countRes.rows[0].count);
    let reacted = false;
    let isOwner = false;
    
    const shopRes = await pool.query(
      `SELECT s.owner_uid FROM product p JOIN shop s ON s.shop_uid = p.shop_uid WHERE p.product_uid = $1`,
      [id]
    );
    
    if (user) {
      const r = await pool.query(`SELECT 1 FROM product_reaction WHERE product_uid = $1 AND user_uid = $2`, [id, user.uid]);
      reacted = r.rowCount! > 0;
      isOwner = shopRes.rows[0]?.owner_uid === user.uid;
    }
    return NextResponse.json({ count, reacted, isOwner });
  } catch {
    return NextResponse.json({ count: 0, reacted: false, isOwner: false });
  }
}

// POST — toggle like
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user } = await authMe();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const shopRes = await pool.query(
      `SELECT s.owner_uid FROM product p JOIN shop s ON s.shop_uid = p.shop_uid WHERE p.product_uid = $1`,
      [id]
    );
    if (!shopRes.rows[0]) return NextResponse.json({ error: "Product not found" }, { status: 404 });
    const isOwner = shopRes.rows[0].owner_uid === user.uid;

    // Remove the like if there is one, otherwise add it. The count is then
    // worked out again, so quick double clicks can't push it off.
    const removed = await pool.query(`DELETE FROM product_reaction WHERE product_uid = $1 AND user_uid = $2`, [id, user.uid]);
    const reacted = removed.rowCount === 0;
    if (reacted) {
      await pool.query(
        `INSERT INTO product_reaction (reaction_uid, product_uid, user_uid) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
        [crypto.randomUUID(), id, user.uid]
      );
    }
    const countRes = await pool.query(
      `UPDATE product SET like_count = (SELECT COUNT(*) FROM product_reaction WHERE product_uid = $1)
       WHERE product_uid = $1 RETURNING like_count`,
      [id]
    );
    const count = countRes.rows[0]?.like_count || 0;

    // Live like count for everyone looking at this product
    await publish(productChannel(id), "product:like", { productId: id, count, reacted, userId: user.uid });

    return NextResponse.json({ count, reacted, isOwner });
  } catch (err) {
    console.error("Reaction error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
