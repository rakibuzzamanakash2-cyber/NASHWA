import pool from "@/database/pool";

export interface WaitingCounts {
  shops: number;
  universities: number;
  events: number;
  reports: number;
  payments: number;
  students: number;
  community: number;
  errors: number;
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
           (SELECT COUNT(*) FROM campus_member WHERE verify_status = 'pending')::int AS students,
           -- community posts and comments that are hidden or have open reports
           ((SELECT COUNT(*) FROM community_post cp WHERE cp.status = 'hidden'
               OR (cp.status = 'visible' AND EXISTS (SELECT 1 FROM community_report r WHERE r.post_uid = cp.post_uid AND r.comment_uid IS NULL AND r.status = 'pending')))
             + (SELECT COUNT(*) FROM community_comment cc WHERE cc.status = 'hidden'
               OR (cc.status = 'visible' AND EXISTS (SELECT 1 FROM community_report r WHERE r.comment_uid = cc.comment_uid AND r.status = 'pending'))))::int AS community,
           -- errors not marked fixed that happened in the last week
           (SELECT COUNT(*) FROM site_error WHERE fixed_at IS NULL AND last_seen > NOW() - INTERVAL '7 days')::int AS errors
  `);
  return res.rows[0];
}
