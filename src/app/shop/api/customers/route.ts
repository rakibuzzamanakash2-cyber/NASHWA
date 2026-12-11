import { NextResponse } from "next/server";
import pool from "@/database/pool";
import { authMe } from "@/app/(authentication)/lib/authMe";

// GET — everyone who ordered from this shop, with how much they bought.
// People with an account are grouped by account; others by email.
export async function GET() {
  const { user, activeShopUid } = await authMe();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!activeShopUid) return NextResponse.json({ error: "Open your shop first" }, { status: 403 });

  try {
    const own = await pool.query(`SELECT 1 FROM shop WHERE shop_uid = $1 AND owner_uid = $2`, [activeShopUid, user.uid]);
    if (!own.rowCount) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });

    const res = await pool.query(
      `WITH o AS (
         SELECT o.*, COALESCE(o.buyer_uid, 'email:' || lower(o.customer_email)) AS who
         FROM order_request o WHERE o.shop_uid = $1
       )
       SELECT who AS key,
              MAX(buyer_uid) AS buyer_uid,
              (ARRAY_AGG(customer_name ORDER BY created_at DESC))[1] AS name,
              (ARRAY_AGG(customer_phone ORDER BY created_at DESC))[1] AS phone,
              (ARRAY_AGG(customer_email ORDER BY created_at DESC))[1] AS email,
              (ARRAY_AGG(COALESCE(city, '') ORDER BY created_at DESC))[1] AS city,
              COUNT(*)::int AS orders,
              COUNT(*) FILTER (WHERE status = 'completed')::int AS completed,
              COUNT(*) FILTER (WHERE status = 'cancelled')::int AS cancelled,
              COALESCE(SUM(total_amount) FILTER (WHERE status = 'completed'), 0)::float AS spent,
              MIN(created_at) AS first_order,
              MAX(created_at) AS last_order
       FROM o GROUP BY who
       ORDER BY spent DESC, last_order DESC
       LIMIT 2000`,
      [activeShopUid],
    );
    return NextResponse.json({ customers: res.rows });
  } catch (err) {
    console.error("customers error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
