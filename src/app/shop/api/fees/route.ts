import { NextResponse } from "next/server";
import pool from "@/database/pool";
import { authMe } from "@/app/(authentication)/lib/authMe";
import { rateSql } from "@/lib/commission";

// GET — the open shop's Nashwa fee: its rate, the fee on each delivered order, and payments
export async function GET() {
  const { user, activeShopUid } = await authMe();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!activeShopUid) return NextResponse.json({ error: "Open your shop first" }, { status: 403 });

  try {
    const shopRes = await pool.query(
      `SELECT ${rateSql("s")}::float AS rate, s.commission_percent IS NOT NULL AS custom, s.platform_debt::float AS due
       FROM shop s WHERE s.shop_uid = $1 AND s.owner_uid = $2`,
      [activeShopUid, user.uid],
    );
    if (!shopRes.rows[0]) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });

    const [sumRes, ordersRes, paymentsRes] = await Promise.all([
      pool.query(
        `SELECT COALESCE(SUM(platform_fee) FILTER (WHERE status = 'completed'), 0)::float AS earned,
                COALESCE(SUM(subtotal) FILTER (WHERE status = 'completed'), 0)::float AS sales,
                (SELECT COALESCE(SUM(amount), 0) FROM platform_payment WHERE shop_uid = $1 AND status = 'approved')::float AS paid,
                (SELECT COALESCE(SUM(amount), 0) FROM platform_payment WHERE shop_uid = $1 AND status = 'pending')::float AS waiting
         FROM order_request WHERE shop_uid = $1`,
        [activeShopUid],
      ),
      pool.query(
        `SELECT order_uid, customer_name, subtotal::float AS subtotal, fee_percent::float AS fee_percent,
                platform_fee::float AS fee, updated_at AS delivered_at
         FROM order_request WHERE shop_uid = $1 AND status = 'completed'
         ORDER BY updated_at DESC LIMIT 50`,
        [activeShopUid],
      ),
      pool.query(
        `SELECT payment_uid, amount::float AS amount, method, status, created_at
         FROM platform_payment WHERE shop_uid = $1 ORDER BY created_at DESC LIMIT 20`,
        [activeShopUid],
      ),
    ]);

    return NextResponse.json({
      ...shopRes.rows[0],
      ...sumRes.rows[0],
      orders: ordersRes.rows,
      payments: paymentsRes.rows,
    });
  } catch (err) {
    console.error("fees error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
