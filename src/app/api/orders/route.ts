import { NextRequest, NextResponse } from "next/server";
import { publishToUser } from "@/lib/realtime";
import pool from "@/database/pool";
import { authMe } from "@/app/(authentication)/lib/authMe";
import { broadcastChatMessage } from "@/lib/chat";
import { getDeliveryCharge, isValidQuantity } from "@/lib/orderRules";
import { feeFor, rateSql } from "@/lib/commission";
import { tooLong } from "@/lib/inputRules";
import { pausedSql } from "@/lib/shopControls";

class OrderError extends Error {
  constructor(message: string, readonly status = 400) {
    super(message);
  }
}

// POST — create an order
export async function POST(req: NextRequest) {
  const { user } = await authMe();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const client = await pool.connect();
  try {
    const body = await req.json();
    const {
      shopUid, customerName, customerEmail, customerPhone,
      deliveryAddress, city, postalCode, note = null,
      deliveryType = "standard",
      messageUid = null, // from chat order form
    } = body;

    for (const value of [shopUid, customerName, customerEmail, customerPhone, deliveryAddress]) {
      if (typeof value !== "string" || !value.trim()) throw new OrderError("Missing required fields");
    }
    if (!["standard", "on_campus"].includes(deliveryType)) {
      throw new OrderError("Invalid delivery type");
    }
    for (const value of [note, city, postalCode]) {
      if (value != null && typeof value !== "string") throw new OrderError("Invalid order details");
    }
    const lengthError = tooLong({
      Name: [customerName, 100],
      Email: [customerEmail, 254],
      Phone: [customerPhone, 30],
      Address: [deliveryAddress, 500],
      City: [city, 100],
      "Postal code": [postalCode, 20],
      Note: [note, 500],
    });
    if (lengthError) throw new OrderError(lengthError);

    await client.query("BEGIN");

    const shopRes = await client.query(
      `SELECT s.owner_uid, s.is_blocked, ${pausedSql("s")} AS paused, ${rateSql("s")}::float AS fee_percent
       FROM shop s WHERE s.shop_uid = $1 AND s.status = 'approved'`,
      [shopUid],
    );
    const shop = shopRes.rows[0];
    if (!shop || shop.is_blocked) throw new OrderError("This shop is currently unavailable");
    if (shop.paused) throw new OrderError("This shop is on a break and not taking orders right now", 409);
    // Buying from your own shop would let a seller fake sales and reviews
    if (shop.owner_uid === user.uid) throw new OrderError("You can't order from your own shop", 403);

    let items = body.items;
    let formData: Record<string, unknown> | null = null;

    if (messageUid) {
      // The seller set the product, price and quantity in the order form, so
      // those come from the saved form. The lock stops it being used twice.
      const formRes = await client.query(
        `SELECT form_data FROM chat_message
         WHERE message_uid = $1 AND shop_uid = $2 AND receiver_uid = $3 AND message_type = 'order_form'
         FOR UPDATE`,
        [messageUid, shopUid, user.uid],
      );
      formData = formRes.rows[0]?.form_data ?? null;
      if (!formData) throw new OrderError("Order form not found", 404);
      if (formData.status !== "pending") throw new OrderError("This order form was already used", 409);
      items = [{ productUid: formData.product_uid, quantity: formData.quantity }];
    }

    if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
      throw new OrderError("Add at least one product");
    }

    let subtotal = 0;
    let deliveryCharge = 0;
    const enrichedItems: {
      productUid: string; productTitle: string; unitPrice: number;
      quantity: number; variant: string | null; lineTotal: number;
    }[] = [];

    // How many of each counted product this order takes
    const taking = new Map<string, number>();

    for (const item of items) {
      if (!isValidQuantity(item?.quantity)) throw new OrderError("Enter a valid quantity");

      // The lock stops two buyers taking the last one at the same time
      const productRes = await client.query(
        `SELECT product_uid, title, price, free_on_campus_delivery,
                inside_delivery_charge, outside_delivery_charge, stock_count
         FROM product WHERE product_uid = $1 AND shop_uid = $2 AND status = 'active'
         FOR UPDATE`,
        [item.productUid ?? null, shopUid],
      );
      const product = productRes.rows[0];
      if (!product) throw new OrderError("This product is not available");
      if (product.stock_count !== null) {
        const wanted = (taking.get(product.product_uid) ?? 0) + item.quantity;
        if (product.stock_count <= 0) throw new OrderError(`${product.title} is sold out`, 409);
        if (wanted > product.stock_count) {
          throw new OrderError(`Only ${product.stock_count} left of ${product.title}`, 409);
        }
        taking.set(product.product_uid, wanted);
      }

      const unitPrice = formData ? Number(formData.unit_price) : Number(product.price);
      const lineTotal = Math.round(unitPrice * item.quantity * 100) / 100;
      subtotal += lineTotal;
      // One delivery for the whole order: charge the highest rate once
      deliveryCharge = Math.max(deliveryCharge, getDeliveryCharge(product, deliveryType));
      enrichedItems.push({
        productUid: product.product_uid,
        productTitle: product.title,
        unitPrice,
        quantity: item.quantity,
        variant: typeof item.variant === "string" ? item.variant.slice(0, 255) : null,
        lineTotal,
      });
    }

    const totalAmount = subtotal + deliveryCharge;
    // This shop's rate now; the order keeps it even if the rate changes later
    const feePercent = Number(shop.fee_percent);
    const platformFee = feeFor(subtotal, feePercent);
    const orderUid = crypto.randomUUID();

    await client.query(
      `INSERT INTO order_request (order_uid, shop_uid, buyer_uid, customer_name, customer_email, customer_phone, delivery_address, city, postal_code, note, delivery_type, payment_method, subtotal, delivery_charge, total_amount, platform_fee, status, stock_taken, fee_percent)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'cod',$12,$13,$14,$15,'pending',$16,$17)`,
      [orderUid, shopUid, user.uid, customerName.trim(), customerEmail.trim(), customerPhone.trim(), deliveryAddress.trim(), city?.trim() || null, postalCode?.trim() || null, note?.trim() || null, deliveryType, subtotal, deliveryCharge, totalAmount, platformFee, taking.size > 0, feePercent],
    );

    for (const [productUid, quantity] of taking) {
      const left = await client.query(
        `UPDATE product SET stock_count = stock_count - $1 WHERE product_uid = $2 RETURNING stock_count, title`,
        [quantity, productUid],
      );
      // The last one went: let the seller know, so they can restock
      if (left.rows[0]?.stock_count === 0) {
        await client.query(
          `INSERT INTO notification (notif_uid, user_uid, shop_uid, type, title, body, link) VALUES ($1,$2,$3,'order','Sold out',$4,'/shop/dashboard?tab=posts')`,
          [crypto.randomUUID(), shop.owner_uid, shopUid, `${left.rows[0].title} is sold out. Add more stock to keep selling it.`],
        );
      }
    }

    for (const item of enrichedItems) {
      await client.query(
        `INSERT INTO order_request_item (order_uid, product_uid, product_title, variant, unit_price, quantity, line_total) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [orderUid, item.productUid, item.productTitle, item.variant, item.unitPrice, item.quantity, item.lineTotal],
      );
    }

    if (formData) {
      await client.query(`UPDATE chat_message SET form_data = $1 WHERE message_uid = $2`, [
        JSON.stringify({
          ...formData,
          status: "submitted",
          order_uid: orderUid,
          customer_name: customerName.trim(),
          customer_phone: customerPhone.trim(),
          delivery_address: deliveryAddress.trim(),
          city: city || "",
          postal_code: postalCode || "",
          delivery_type: deliveryType,
          payment_method: "cod",
          delivery_charge: deliveryCharge,
          total_amount: totalAmount,
        }),
        messageUid,
      ]);
    }

    await client.query(
      `INSERT INTO notification (notif_uid, user_uid, shop_uid, type, title, body, link) VALUES ($1,$2,$3,'order','New order',$4,$5)`,
      [crypto.randomUUID(), shop.owner_uid, shopUid, `${customerName.trim()} ordered for ৳${totalAmount.toFixed(0)}.`, `/shop/dashboard?tab=orders`],
    );

    await client.query("COMMIT");

    if (messageUid) await broadcastChatMessage(messageUid);
    await publishToUser(shop.owner_uid, "notification:new", { title: "New order", unread: 1 });

    return NextResponse.json({ success: true, orderUid, total: totalAmount });
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    if (err instanceof OrderError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("Order create error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  } finally {
    client.release();
  }
}

// GET — user's orders
export async function GET() {
  const { user } = await authMe();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const res = await pool.query(`
      SELECT o.*, s.shop_name, s.profile_photo_url AS shop_photo,
             COALESCE((SELECT json_agg(row_to_json(oi)) FROM order_request_item oi WHERE oi.order_uid = o.order_uid), '[]') AS items
      FROM order_request o
      JOIN shop s ON s.shop_uid = o.shop_uid
      WHERE o.buyer_uid = $1
      ORDER BY o.created_at DESC
    `, [user.uid]);
    return NextResponse.json({ orders: res.rows });
  } catch (err) {
    console.error("Orders GET error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
