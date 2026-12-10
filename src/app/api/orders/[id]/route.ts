import { NextRequest, NextResponse } from "next/server";
import pool from "@/database/pool";
import { authMe } from "@/app/(authentication)/lib/authMe";
import { broadcastChatMessage } from "@/lib/chat";
import { canChangeStatus } from "@/lib/orderRules";

const STATUS_MESSAGES: Record<string, string> = {
  confirmed: "Your order has been confirmed! 🎉",
  cancelled: "Your order was cancelled.",
  completed: "Your order is completed! Thank you for your purchase.",
};

// PATCH — update order status. The shop owner can do every step; the customer
// can only cancel an order that is still waiting.
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user } = await authMe();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const client = await pool.connect();
  try {
    const { status } = await req.json();
    if (!STATUS_MESSAGES[status]) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }

    await client.query("BEGIN");

    // Lock the order, so two clicks can't both complete it
    const orderRes = await client.query(
      `SELECT o.*, s.owner_uid FROM order_request o
       JOIN shop s ON s.shop_uid = o.shop_uid
       WHERE o.order_uid = $1
       FOR UPDATE OF o`,
      [id],
    );
    const order = orderRes.rows[0];
    if (!order) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    const isOwner = order.owner_uid === user.uid;
    const isCustomerCancelling =
      order.buyer_uid === user.uid && order.status === "pending" && status === "cancelled";
    if (!isOwner && !isCustomerCancelling) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }
    if (!canChangeStatus(order.status, status)) {
      await client.query("ROLLBACK");
      return NextResponse.json(
        { error: `A ${order.status} order can't be changed to ${status}` },
        { status: 409 },
      );
    }

    await client.query(
      `UPDATE order_request SET status = $1, updated_at = NOW() WHERE order_uid = $2`,
      [status, id],
    );

    // The platform fee is owed once the order is completed
    if (status === "completed") {
      await client.query(
        `UPDATE shop
         SET debt_since = CASE WHEN platform_debt <= 0 AND $1::numeric > 0 THEN NOW() ELSE debt_since END,
             platform_debt = platform_debt + $1::numeric,
             total_revenue = total_revenue + $2::numeric,
             total_sales = total_sales + 1
         WHERE shop_uid = $3`,
        [order.platform_fee, order.total_amount, order.shop_uid],
      );
      await client.query(
        `UPDATE product p SET sold_count = p.sold_count + i.quantity
         FROM (SELECT product_uid, SUM(quantity)::int AS quantity
               FROM order_request_item WHERE order_uid = $1 GROUP BY product_uid) i
         WHERE p.product_uid = i.product_uid`,
        [id],
      );
    }

    // If the order came from a chat order form, update the form too
    const formRes = await client.query(
      `UPDATE chat_message
       SET form_data = jsonb_set(form_data, '{status}', to_jsonb($1::text))
       WHERE shop_uid = $2 AND message_type = 'order_form' AND form_data->>'order_uid' = $3
       RETURNING message_uid`,
      [status, order.shop_uid, id],
    );

    // Tell the other side
    if (isCustomerCancelling && !isOwner) {
      await client.query(
        `INSERT INTO notification (notif_uid, user_uid, shop_uid, type, title, body, link) VALUES ($1,$2,$3,'order_update','Order cancelled',$4,'/shop/dashboard')`,
        [crypto.randomUUID(), order.owner_uid, order.shop_uid, `${order.customer_name} cancelled an order of ৳${Number(order.total_amount).toFixed(0)}`],
      );
    } else if (order.buyer_uid) {
      await client.query(
        `INSERT INTO notification (notif_uid, user_uid, type, title, body, link) VALUES ($1,$2,'order_update',$3,$4,$5)`,
        [crypto.randomUUID(), order.buyer_uid, `Order ${status}`, STATUS_MESSAGES[status], `/profile?tab=orders`],
      );
    }

    await client.query("COMMIT");

    if (order.buyer_uid) {
      for (const row of formRes.rows) {
        await broadcastChatMessage(row.message_uid, order.buyer_uid);
      }
    }

    if (global.io) {
      const toOwner = isCustomerCancelling && !isOwner;
      global.io
        .to(`user:${toOwner ? order.owner_uid : order.buyer_uid}`)
        .emit("notification:new", {
          title: toOwner ? "An order was cancelled" : STATUS_MESSAGES[status],
          unread: 1,
        });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("Order status update error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  } finally {
    client.release();
  }
}
