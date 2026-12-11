import pool from "@/database/pool";
import { DEFAULT_RATE_SQL, rateSql } from "@/lib/commission";

// Every shop's rate and money: fees from delivered orders, what Nashwa received, what is still due
export async function loadCommission() {
  const [defRes, shopsRes, logRes] = await Promise.all([
    pool.query(`SELECT ${DEFAULT_RATE_SQL}::float AS rate`),
    pool.query(
      `SELECT s.shop_uid, s.shop_name, s.is_blocked, u.username AS owner,
              s.commission_percent::float AS custom_rate, ${rateSql("s")}::float AS rate,
              COALESCE(o.sales, 0)::float AS sales, COALESCE(o.earned, 0)::float AS earned,
              COALESCE(o.orders, 0)::int AS orders,
              COALESCE(p.received, 0)::float AS received, COALESCE(p.waiting, 0)::float AS waiting,
              s.platform_debt::float AS due
       FROM shop s
       JOIN users u ON u.uid = s.owner_uid
       LEFT JOIN (
         SELECT shop_uid, SUM(subtotal) AS sales, SUM(platform_fee) AS earned, COUNT(*) AS orders
         FROM order_request WHERE status = 'completed' GROUP BY shop_uid
       ) o ON o.shop_uid = s.shop_uid
       LEFT JOIN (
         SELECT shop_uid, SUM(amount) FILTER (WHERE status = 'approved') AS received,
                SUM(amount) FILTER (WHERE status = 'pending') AS waiting
         FROM platform_payment GROUP BY shop_uid
       ) p ON p.shop_uid = s.shop_uid
       WHERE s.status = 'approved'
       ORDER BY earned DESC, s.shop_name`,
    ),
    pool.query(
      `SELECT c.id, c.shop_uid, s.shop_name, c.old_percent::float AS old_percent, c.new_percent::float AS new_percent,
              c.note, c.created_at
       FROM commission_change c LEFT JOIN shop s ON s.shop_uid = c.shop_uid
       ORDER BY c.created_at DESC LIMIT 30`,
    ),
  ]);
  return { defaultRate: defRes.rows[0].rate as number, shops: shopsRes.rows, changes: logRes.rows };
}
