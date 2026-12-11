import pool from "@/database/pool";
import { RANGE_SHAPE, type PlatformExtras, type ReportRange, type SalesReport } from "@/lib/salesReport";

// Builds sales reports from the database. Used by the seller's Sales tab
// (one shop) and by the admin (one shop, or the whole site).
//
// Sales are the product totals of delivered orders, dated by the day the
// order was placed. Delivery charges are not included. Days and months are
// counted in Bangladesh time, so an order placed at 11pm in Dhaka counts on
// that day, not the next.

const TZ = "Asia/Dhaka";

type Window = { first_day: string; cur_start: Date; prev_start: Date };

// The first day (or month) shown, its start as a moment in time, and the
// start of the equally long period before it, for the comparison.
// first_day comes back as text so the driver can't shift it into another time zone.
async function reportWindow(range: ReportRange): Promise<Window> {
  const { buckets, unit } = RANGE_SHAPE[range];
  const sql =
    unit === "day"
      ? `SELECT to_char(first_day, 'YYYY-MM-DD') AS first_day,
                first_day AT TIME ZONE '${TZ}' AS cur_start,
                (first_day - $1::int) AT TIME ZONE '${TZ}' AS prev_start
         FROM (SELECT (now() AT TIME ZONE '${TZ}')::date - ($1::int - 1) AS first_day) w`
      : `SELECT to_char(first_day, 'YYYY-MM-DD') AS first_day,
                first_day AT TIME ZONE '${TZ}' AS cur_start,
                (first_day - make_interval(months => $1::int)) AT TIME ZONE '${TZ}' AS prev_start
         FROM (SELECT date_trunc('month', now() AT TIME ZONE '${TZ}') - make_interval(months => $1::int - 1) AS first_day) w`;
  return (await pool.query(sql, [buckets])).rows[0];
}

/**
 * The report for one shop, or for every shop together when shopUid is null.
 * Orders of every shop count for the whole site, including shops that were
 * later blocked: the money changed hands either way.
 */
export async function buildSalesReport(shopUid: string | null, range: ReportRange): Promise<SalesReport> {
  const { buckets, unit } = RANGE_SHAPE[range];
  const win = await reportWindow(range);
  const step = unit === "day" ? "1 day" : "1 month";
  // $1 is the shop, or null for the whole site
  const shopFilter = "($1::varchar IS NULL OR o.shop_uid = $1)";

  const [pointsRes, summaryRes, topRes] = await Promise.all([
    pool.query(
      `SELECT to_char(b.bucket, 'YYYY-MM-DD') AS date,
              COALESCE(SUM(o.subtotal), 0)::float AS sales,
              COUNT(o.order_uid)::int AS orders
       FROM generate_series($2::timestamp, $2::timestamp + ($3::int - 1) * $4::interval, $4::interval) AS b(bucket)
       LEFT JOIN order_request o
         ON ${shopFilter} AND o.status = 'completed' AND o.created_at >= $5
        AND date_trunc('${unit}', o.created_at AT TIME ZONE '${TZ}') = b.bucket
       GROUP BY b.bucket
       ORDER BY b.bucket`,
      [shopUid, win.first_day, buckets, step, win.cur_start],
    ),
    pool.query(
      `SELECT
         COALESCE(SUM(subtotal) FILTER (WHERE status = 'completed' AND created_at >= $2), 0)::float AS sales,
         COUNT(*) FILTER (WHERE status = 'completed' AND created_at >= $2)::int AS orders,
         COUNT(*) FILTER (WHERE status = 'cancelled' AND created_at >= $2)::int AS cancelled,
         COUNT(*) FILTER (WHERE created_at >= $2)::int AS all_orders,
         COALESCE(SUM(platform_fee) FILTER (WHERE status = 'completed' AND created_at >= $2), 0)::float AS fee,
         COUNT(DISTINCT COALESCE(buyer_uid, customer_phone)) FILTER (WHERE status = 'completed' AND created_at >= $2)::int AS customers,
         COALESCE(SUM(subtotal) FILTER (WHERE status = 'completed' AND created_at < $2), 0)::float AS prev_sales,
         COUNT(*) FILTER (WHERE status = 'completed' AND created_at < $2)::int AS prev_orders
       FROM order_request o
       WHERE ${shopFilter} AND created_at >= $3`,
      [shopUid, win.cur_start, win.prev_start],
    ),
    pool.query(
      `SELECT i.product_uid, MAX(i.product_title) AS title,
              SUM(i.quantity)::int AS quantity, SUM(i.line_total)::float AS sales,
              MAX(s.shop_name) AS shop_name
       FROM order_request_item i
       JOIN order_request o ON o.order_uid = i.order_uid
       LEFT JOIN shop s ON s.shop_uid = o.shop_uid
       WHERE ${shopFilter} AND o.status = 'completed' AND o.created_at >= $2
       -- a deleted product has no id any more; keep its sales under its title
       GROUP BY i.product_uid, CASE WHEN i.product_uid IS NULL THEN o.shop_uid || i.product_title END
       ORDER BY sales DESC, quantity DESC
       LIMIT $3`, // the five best sellers
      [shopUid, win.cur_start, 5],
    ),
  ]);

  const s = summaryRes.rows[0];
  return {
    range,
    points: pointsRes.rows,
    summary: {
      sales: s.sales,
      orders: s.orders,
      cancelled: s.cancelled,
      allOrders: s.all_orders,
      fee: s.fee,
      customers: s.customers,
      previous: { sales: s.prev_sales, orders: s.prev_orders },
    },
    topProducts: topRes.rows.map((row) => ({
      productUid: row.product_uid,
      title: row.title,
      quantity: row.quantity,
      sales: row.sales,
      // Only the site-wide list says whose product it is
      ...(shopUid ? {} : { shopName: row.shop_name }),
    })),
  };
}

/** What only the whole-site report has: who sold, where, what, and Nashwa's own money. */
export async function buildPlatformExtras(range: ReportRange): Promise<PlatformExtras> {
  const win = await reportWindow(range);
  const cur = win.cur_start;

  const [shopsRes, unisRes, catsRes, moneyRes] = await Promise.all([
    pool.query(
      `SELECT s.shop_uid, s.shop_name, s.is_blocked, s.platform_debt::float AS owes,
              COALESCE(SUM(o.subtotal), 0)::float AS sales, COUNT(o.order_uid)::int AS orders,
              COALESCE(SUM(o.platform_fee), 0)::float AS fee
       FROM order_request o
       JOIN shop s ON s.shop_uid = o.shop_uid
       WHERE o.status = 'completed' AND o.created_at >= $1
       GROUP BY s.shop_uid
       ORDER BY sales DESC
       LIMIT 20`,
      [cur],
    ),
    pool.query(
      // A shop belongs to at most one university; shops without one are grouped together
      `SELECT pu.university_uid, pu.university_name,
              COALESCE(SUM(o.subtotal), 0)::float AS sales, COUNT(o.order_uid)::int AS orders,
              COUNT(DISTINCT o.shop_uid)::int AS shops
       FROM order_request o
       LEFT JOIN shop_join_university j ON j.shop_uid = o.shop_uid AND j.status = 'approved'
       LEFT JOIN partner_university pu ON pu.university_uid = j.university_uid
       WHERE o.status = 'completed' AND o.created_at >= $1
       GROUP BY pu.university_uid, pu.university_name
       ORDER BY sales DESC`,
      [cur],
    ),
    pool.query(
      // The category the product has now; a deleted product counts as "Other"
      `SELECT COALESCE(p.category, 'Other') AS category,
              COALESCE(SUM(i.line_total), 0)::float AS sales, SUM(i.quantity)::int AS quantity
       FROM order_request_item i
       JOIN order_request o ON o.order_uid = i.order_uid
       LEFT JOIN product p ON p.product_uid = i.product_uid
       WHERE o.status = 'completed' AND o.created_at >= $1
       GROUP BY 1
       ORDER BY sales DESC`,
      [cur],
    ),
    pool.query(
      `SELECT
         (SELECT COALESCE(SUM(amount), 0) FROM platform_payment WHERE status = 'approved' AND reviewed_at >= $1)::float AS collected,
         (SELECT COALESCE(SUM(platform_debt), 0) FROM shop)::float AS owed,
         (SELECT COUNT(*) FROM shop WHERE platform_debt > 0)::int AS shops_owing,
         (SELECT COUNT(DISTINCT shop_uid) FROM order_request WHERE status = 'completed' AND created_at >= $1)::int AS active_shops,
         (SELECT COUNT(*) FROM shop WHERE status = 'approved' AND approved_at >= $1)::int AS new_shops,
         (SELECT COUNT(*) FROM users WHERE role IN ('customer', 'seller') AND created_at >= $1)::int AS new_people`,
      [cur],
    ),
  ]);

  const m = moneyRes.rows[0];
  return {
    shops: shopsRes.rows.map((row) => ({
      shopUid: row.shop_uid,
      shopName: row.shop_name,
      blocked: row.is_blocked,
      sales: row.sales,
      orders: row.orders,
      fee: row.fee,
      owes: row.owes,
    })),
    universities: unisRes.rows.map((row) => ({
      universityUid: row.university_uid,
      name: row.university_name,
      sales: row.sales,
      orders: row.orders,
      shops: row.shops,
    })),
    categories: catsRes.rows.map((row) => ({ category: row.category, sales: row.sales, quantity: row.quantity })),
    money: {
      collected: m.collected,
      owed: m.owed,
      shopsOwing: m.shops_owing,
      activeShops: m.active_shops,
      newShops: m.new_shops,
      newPeople: m.new_people,
    },
  };
}
