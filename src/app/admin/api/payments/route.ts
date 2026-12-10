import { NextResponse } from "next/server";
import pool from "@/database/pool";
import { adminAuthMe } from "@/app/admin/lib/adminAuthMe";
import { sendNotification } from "@/lib/notify";

// POST — approve or reject a platform fee payment
export async function POST(request: Request) {
  if (request.headers.get("x-requested-with") !== "XMLHttpRequest") {
    return NextResponse.json({ message: "Security check failed." }, { status: 403 });
  }
  const { admin } = await adminAuthMe();
  if (!admin) {
    return NextResponse.json({ message: "Unauthorized admin access." }, { status: 401 });
  }

  const client = await pool.connect();
  try {
    const { payment_uid, action } = await request.json();
    if (!payment_uid || !["approve", "reject"].includes(action)) {
      return NextResponse.json({ message: "Invalid request." }, { status: 400 });
    }
    const approved = action === "approve";

    await client.query("BEGIN");
    const paymentRes = await client.query(
      `UPDATE platform_payment
       SET status = $1, reviewed_at = NOW(), reviewed_by = $2
       WHERE payment_uid = $3 AND status = 'pending'
       RETURNING shop_uid, amount`,
      [approved ? "approved" : "rejected", admin.admin_uid, payment_uid],
    );
    const payment = paymentRes.rows[0];
    if (!payment) {
      await client.query("ROLLBACK");
      return NextResponse.json({ message: "This payment was already reviewed." }, { status: 409 });
    }

    if (approved) {
      await client.query(
        `UPDATE shop
         SET platform_debt = GREATEST(0, platform_debt - $1::numeric),
             last_payment_at = NOW(),
             debt_since = CASE WHEN platform_debt > $1::numeric THEN debt_since ELSE NULL END,
             is_blocked = CASE WHEN platform_debt > $1::numeric THEN is_blocked ELSE FALSE END
         WHERE shop_uid = $2`,
        [payment.amount, payment.shop_uid],
      );
    }
    const shopRes = await client.query(
      "SELECT owner_uid, shop_name FROM shop WHERE shop_uid = $1",
      [payment.shop_uid],
    );
    await client.query("COMMIT");

    const shop = shopRes.rows[0];
    if (shop) {
      await sendNotification({
        userUid: shop.owner_uid,
        type: approved ? "platform_payment_approved" : "platform_payment_rejected",
        title: approved ? "Payment approved" : "Payment not approved",
        body: approved
          ? `Your payment of ৳${payment.amount} for "${shop.shop_name}" was approved.`
          : `We couldn't confirm your payment of ৳${payment.amount} for "${shop.shop_name}". Please check the transaction ID and send it again.`,
        link: "/shop/dashboard",
      });
    }

    return NextResponse.json({
      success: true,
      message: approved ? "Payment approved." : "Payment rejected.",
    });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("Admin payment review error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  } finally {
    client.release();
  }
}
