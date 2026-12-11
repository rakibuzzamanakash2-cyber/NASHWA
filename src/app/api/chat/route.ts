import { NextRequest, NextResponse } from "next/server";
import { publishToUser } from "@/lib/realtime";
import pool from "@/database/pool";
import { authMe } from "@/app/(authentication)/lib/authMe";
import { isOurPhotoUrl } from "@/lib/inputRules";

// GET — load chat messages or list threads
export async function GET(req: NextRequest) {
  const { user } = await authMe();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const shopUid = searchParams.get("shopUid");
  const customerUid = searchParams.get("customerUid");
  const listThreads = searchParams.get("listThreads") === "true";
  const unreadCountParam = searchParams.get("unreadCount") === "true";

  try {
    if (unreadCountParam) {
      const countRes = await pool.query(
        `SELECT COUNT(*)::int AS unread_count FROM chat_message WHERE receiver_uid = $1 AND sender_role = 'seller' AND is_read = FALSE`,
        [user.uid]
      );
      return NextResponse.json({ success: true, unread_count: countRes.rows[0].unread_count });
    }

    // ── Case 1: List threads ───────────────────────────────────
    if (listThreads) {
      if (!shopUid) {
        // Customer threads (conversations they had with different shops)
        const threadsRes = await pool.query(
          `WITH user_chats AS (
             SELECT DISTINCT ON (shop_uid)
               shop_uid,
               message_text,
               created_at
             FROM chat_message
             WHERE (sender_uid = $1 AND sender_role = 'customer') OR (receiver_uid = $1 AND sender_role = 'seller')
             ORDER BY shop_uid, created_at DESC
           )
           SELECT uc.shop_uid, s.shop_name, s.profile_photo_url AS shop_avatar,
                  uc.message_text AS last_message, uc.created_at AS last_message_time,
                  (SELECT COUNT(*)::int FROM chat_message WHERE shop_uid = uc.shop_uid AND receiver_uid = $1 AND sender_role = 'seller' AND is_read = FALSE) AS unread_count
           FROM user_chats uc
           JOIN shop s ON s.shop_uid = uc.shop_uid
           ORDER BY uc.created_at DESC`,
          [user.uid]
        );
        return NextResponse.json({ success: true, threads: threadsRes.rows });
      } else {
        // Merchant threads (conversations a shop owner had with customers)
        const shopRes = await pool.query(`SELECT owner_uid FROM shop WHERE shop_uid = $1`, [shopUid]);
        if (!shopRes.rows[0]) return NextResponse.json({ error: "Shop not found" }, { status: 404 });
        if (shopRes.rows[0].owner_uid !== user.uid) {
          return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }

        const threadsRes = await pool.query(
          `WITH threads AS (
             SELECT 
               CASE WHEN sender_uid = $2 THEN receiver_uid ELSE sender_uid END AS customer_uid,
               message_text,
               created_at
             FROM chat_message
             WHERE shop_uid = $1
           ),
           latest_msg AS (
             SELECT DISTINCT ON (customer_uid) customer_uid, message_text, created_at
             FROM threads
             ORDER BY customer_uid, created_at DESC
           )
           SELECT lm.customer_uid, u.username AS customer_name, u.profile_photo_url AS customer_avatar, 
                  lm.message_text AS last_message, lm.created_at AS last_message_time,
                  (SELECT COUNT(*)::int FROM chat_message WHERE shop_uid = $1 AND sender_uid = lm.customer_uid AND receiver_uid = $2 AND sender_role = 'customer' AND is_read = FALSE) AS unread_count
           FROM latest_msg lm
           JOIN users u ON u.uid = lm.customer_uid
           ORDER BY lm.created_at DESC`,
          [shopUid, user.uid]
        );
        return NextResponse.json({ success: true, threads: threadsRes.rows });
      }
    }

    // ── Case 2: Fetch message history ──────────────────────────
    if (!shopUid) {
      return NextResponse.json({ error: "shopUid required" }, { status: 400 });
    }

    const shopRes = await pool.query(
      `SELECT owner_uid, shop_name, profile_photo_url FROM shop WHERE shop_uid = $1`,
      [shopUid]
    );
    if (!shopRes.rows[0]) return NextResponse.json({ error: "Shop not found" }, { status: 404 });

    const shopOwnerUid = shopRes.rows[0].owner_uid;
    const targetCustomerUid = customerUid || user.uid;

    if (user.uid !== shopOwnerUid && user.uid !== targetCustomerUid) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const messagesRes = await pool.query(
      `SELECT m.message_uid, m.sender_uid, m.receiver_uid, m.shop_uid, m.sender_role, m.message_text,
              m.message_type, m.image_url, m.form_data, m.product_ref_uid, m.created_at,
              u_send.username AS sender_name, u_send.profile_photo_url AS sender_avatar
       FROM chat_message m
       JOIN users u_send ON u_send.uid = m.sender_uid
       WHERE m.shop_uid = $1 AND (
         (m.sender_uid = $2 AND m.receiver_uid = $3) OR
         (m.sender_uid = $3 AND m.receiver_uid = $2)
       )
       ORDER BY m.created_at ASC`,
      [shopUid, targetCustomerUid, shopOwnerUid]
    );

    const isSellerViewParam = searchParams.get("isSellerView") === "true";

    // Mark messages as read
    if (isSellerViewParam) {
      await pool.query(
        `UPDATE chat_message SET is_read = TRUE 
         WHERE shop_uid = $1 AND receiver_uid = $2 AND sender_role = 'customer' AND is_read = FALSE`,
        [shopUid, user.uid]
      );
    } else {
      await pool.query(
        `UPDATE chat_message SET is_read = TRUE 
         WHERE shop_uid = $1 AND receiver_uid = $2 AND sender_role = 'seller' AND is_read = FALSE`,
        [shopUid, user.uid]
      );
    }

    return NextResponse.json({
      success: true,
      messages: messagesRes.rows,
      shop: shopRes.rows[0],
    });
  } catch (err) {
    console.error("Chat GET error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// POST — send a message
export async function POST(req: NextRequest) {
  const { user } = await authMe();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const {
      shopUid, messageText, messageType = "text", productRefUid = null,
      imageUrl = null, formData = null, receiverUid, isShopMode = false,
    } = await req.json();
    if (!shopUid || typeof messageText !== "string" || !messageText.trim()) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }
    if (messageText.length > 2000) {
      return NextResponse.json({ error: "Message is too long (2000 characters max)" }, { status: 400 });
    }
    if (!["text", "image", "product_ref", "order_form"].includes(messageType)) {
      return NextResponse.json({ error: "Invalid message type" }, { status: 400 });
    }

    if (messageType === "image" && !isOurPhotoUrl(imageUrl)) {
      return NextResponse.json({ error: "The photo was not uploaded. Try again." }, { status: 400 });
    }

    const shopCheck = await pool.query(
      `SELECT owner_uid FROM shop WHERE shop_uid = $1 AND status = 'approved'`,
      [shopUid]
    );
    if (!shopCheck.rows[0]) return NextResponse.json({ error: "Shop not found" }, { status: 404 });
    const shopOwnerUid = shopCheck.rows[0].owner_uid;

    // Only the owner can write as the shop
    if (isShopMode && user.uid !== shopOwnerUid) {
      return NextResponse.json({ error: "You can't send messages for this shop" }, { status: 403 });
    }
    if (messageType === "order_form" && !isShopMode) {
      return NextResponse.json({ error: "Only the shop can send an order form" }, { status: 403 });
    }

    const actualReceiverUid = isShopMode ? receiverUid : shopOwnerUid;
    if (!actualReceiverUid) {
      return NextResponse.json({ error: "receiverUid is required" }, { status: 400 });
    }
    if (isShopMode) {
      const customer = await pool.query(`SELECT 1 FROM users WHERE uid = $1`, [actualReceiverUid]);
      if (customer.rowCount === 0) {
        return NextResponse.json({ error: "Customer not found" }, { status: 404 });
      }
    }

    // A shared product must be a live product of this shop
    if (productRefUid != null) {
      const product = await pool.query(
        `SELECT 1 FROM product WHERE product_uid = $1 AND shop_uid = $2 AND status = 'active'`,
        [String(productRefUid), shopUid]
      );
      if (product.rowCount === 0) return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    // Build the order form from the saved product, not from the browser's copy
    let savedFormData: string | null = null;
    if (messageType === "order_form") {
      const quantity = Number(formData?.quantity);
      const unitPrice = Number(formData?.unit_price);
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 1000) {
        return NextResponse.json({ error: "Quantity must be between 1 and 1000" }, { status: 400 });
      }
      if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
        return NextResponse.json({ error: "Enter a valid price" }, { status: 400 });
      }
      const productRes = await pool.query(
        `SELECT product_uid, title, inside_delivery_charge, outside_delivery_charge, free_on_campus_delivery
         FROM product WHERE product_uid = $1 AND shop_uid = $2 AND status = 'active'`,
        [formData?.product_uid ?? null, shopUid]
      );
      const product = productRes.rows[0];
      if (!product) return NextResponse.json({ error: "Product not found" }, { status: 404 });

      savedFormData = JSON.stringify({
        status: "pending",
        product_uid: product.product_uid,
        product_title: product.title,
        unit_price: unitPrice,
        quantity,
        inside_delivery_charge: Number(product.inside_delivery_charge),
        outside_delivery_charge: Number(product.outside_delivery_charge),
        free_on_campus_delivery: product.free_on_campus_delivery,
      });
    }

    const senderRole = isShopMode ? "seller" : "customer";
    const msgUid = crypto.randomUUID();

    await pool.query(
      `INSERT INTO chat_message (message_uid, sender_uid, receiver_uid, shop_uid, sender_role, message_type, message_text, image_url, product_ref_uid, form_data)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [msgUid, user.uid, actualReceiverUid, shopUid, senderRole, messageType, messageText.trim(), messageType === "image" ? imageUrl : null, productRefUid ?? null, savedFormData]
    );

    // Fetch the inserted message with sender metadata
    const insertedRes = await pool.query(
      `SELECT m.message_uid, m.sender_uid, m.receiver_uid, m.shop_uid, m.sender_role, m.message_text,
              m.message_type, m.image_url, m.form_data, m.product_ref_uid, m.created_at,
              u.username AS sender_name, u.profile_photo_url AS sender_avatar
       FROM chat_message m
       JOIN users u ON u.uid = m.sender_uid
       WHERE m.message_uid = $1 LIMIT 1`,
      [msgUid]
    );

    const message = insertedRes.rows[0];

    // Live: the message goes to both people in the chat (the sender's other
    // tabs too), and the receiver gets a notification
    await Promise.all([
      publishToUser(user.uid, "chat:message", message),
      publishToUser(actualReceiverUid, "chat:message", message),
      publishToUser(actualReceiverUid, "notification:new", {
        title: `New message from ${isShopMode ? "Shop" : user.username}`,
        unread: 1,
      }),
    ]);

    return NextResponse.json({ success: true, message });
  } catch (err) {
    console.error("Chat POST error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
