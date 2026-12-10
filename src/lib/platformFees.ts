import pool from "@/database/pool";

export const PAYMENT_METHODS = ["bkash", "nagad", "bank"];

// Hides shops that have owed platform fees for more than 30 days
export async function blockOverdueShops() {
  await pool.query(`
    UPDATE shop
    SET is_blocked = TRUE
    WHERE status = 'approved'
      AND is_blocked = FALSE
      AND platform_debt > 0
      AND debt_since < NOW() - INTERVAL '30 days'
  `);
}
