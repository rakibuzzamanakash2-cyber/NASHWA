import pool from "@/database/pool";

export interface WaitingCounts {
  shops: number;
  universities: number;
  events: number;
  reports: number;
  payments: number;
  students: number;
}

// How many things need an answer from an admin
export async function getWaitingCounts(): Promise<WaitingCounts> {
  const res = await pool.query(`
    SELECT (SELECT COUNT(*) FROM shop WHERE status = 'pending')::int AS shops,
           -- shops asking to join, plus people asking to add an institution
           ((SELECT COUNT(*) FROM shop_join_university WHERE status = 'pending')
             + (SELECT COUNT(*) FROM partner_university WHERE status = 'pending'))::int AS universities,
           (SELECT COUNT(*) FROM event_product WHERE status = 'pending')::int AS events,
           -- products with open reports, not single reports: the admin decides per product
           (SELECT COUNT(DISTINCT r.product_uid) FROM report r JOIN product p ON p.product_uid = r.product_uid
             WHERE r.status = 'pending' AND p.status <> 'removed')::int AS reports,
           (SELECT COUNT(*) FROM platform_payment WHERE status = 'pending')::int AS payments,
           (SELECT COUNT(*) FROM campus_member WHERE verify_status = 'pending')::int AS students
  `);
  return res.rows[0];
}
