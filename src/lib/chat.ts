import pool from "@/database/pool";
import { publishToUser, realtimeEnabled } from "@/lib/realtime";

// Sends a saved chat message to both sides again, for example after the
// status of its order form changed.
export async function broadcastChatMessage(messageUid: string) {
  if (!realtimeEnabled()) return;
  const res = await pool.query(
    `SELECT m.message_uid, m.sender_uid, m.receiver_uid, m.shop_uid, m.sender_role, m.message_text,
            m.message_type, m.image_url, m.form_data, m.product_ref_uid, m.created_at,
            u.username AS sender_name, u.profile_photo_url AS sender_avatar
     FROM chat_message m
     JOIN users u ON u.uid = m.sender_uid
     WHERE m.message_uid = $1`,
    [messageUid],
  );
  const message = res.rows[0];
  if (message) {
    // to both people in the chat
    await Promise.all([
      publishToUser(message.sender_uid, "chat:message", message),
      publishToUser(message.receiver_uid, "chat:message", message),
    ]);
  }
}
