import { NextRequest, NextResponse } from "next/server";
import pool from "@/database/pool";
import { authMe } from "@/app/(authentication)/lib/authMe";
import { RANGE_SHAPE, toReportRange, type SalesReport } from "@/lib/salesReport";

// Days and months are counted in Bangladesh time, so an order placed at
// 11pm in Dhaka counts on that day, not the next.
const TZ = "Asia/Dhaka";

// GET ?shopUid=…&range=7d|30d|12m — the owner's sales report.
// Sales are the product totals of delivered orders, dated by the day the
// order was placed. Delivery charges are not included.
export async function GET(req: NextRequest) {
  const { user } = await authMe();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const shopUid = req.nextUrl.searchParams.get("shopUid");
  if (!shopUid) return NextResponse.json({ error: "Shop UID required" }, { status: 400 });
  const range = toReportRange(req.nextUrl.searchParams.get("range"));
  const { buckets, unit } = RANGE_SHAPE[range];

  try {
    const shopRes = await pool.query("SELECT owner_uid FROM shop WHERE shop_uid = $1", [shopUid]);
    const shop = shopRes.rows[0];
    if (!shop) return NextResponse.json({ error: "Shop not found" }, { status: 404 });
    if (shop.owner_uid !== user.uid) {
      return NextResponse.json({ error: "Unauthorized shop access" }, { status: 403 });
    }

    // The first day (or month) shown, its start as a moment in time, and the
    // start of the equally long period before it, for the comparison.
    // first_day comes back as text so the driver can't shift it into another time zone.
    const windowSql =
      unit === "day"
        ? `SELECT to_char(first_day, 'YYYY-MM-DD') AS first_day,
                  first_day AT TIME ZONE '${TZ}' AS cur_start,
                  (first_day - $1::int) AT TIME ZONE '${TZ}' AS prev_start
           FROM (SELECT (now() AT TIME ZONE '${TZ}')::date - ($1::int - 1) AS first_day) w`
        : `SELECT to_char(first_day, 'YYYY-MM-DD') AS first_day,
                  first_day AT TIME ZONE '${TZ}' AS cur_start,
                  (first_day - make_interval(months => $1::int)) AT TIME ZONE '${TZ}' AS prev_start
           FROM (SELECT date_trunc('month', now() AT TIME ZONE '${TZ}') - make_interval(months => $1::int - 1) AS first_day) w`;
    const win = (await pool.query(windowSql, [buckets])).rows[0];

    const step = unit === "day" ? "1 day" : "1 month";
    const [pointsRes, summaryRes, topRes] = await Promise.all([
      pool.query(
        `SELECT to_char(b.bucket, 'YYYY-MM-DD') AS date,
                COALESCE(SUM(o.subtotal), 0)::float AS sales,
                COUNT(o.order_uid)::int AS orders
         FROM generate_series($2::timestamp, $2::timestamp + ($3::int - 1) * $4::interval, $4::interval) AS b(bucket)
         LEFT JOIN order_request o
           ON o.shop_uid = $1 AND o.status = 'completed' AND o.created_at >= $5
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
         FROM order_request
         WHERE shop_uid = $1 AND created_at >= $3`,
        [shopUid, win.cur_start, win.prev_start],
      ),
      pool.query(
        `SELECT i.product_uid, MAX(i.product_title) AS title,
                SUM(i.quantity)::int AS quantity, SUM(i.line_total)::float AS sales
         FROM order_request_item i
         JOIN order_request o ON o.order_uid = i.order_uid
         WHERE o.shop_uid = $1 AND o.status = 'completed' AND o.created_at >= $2
         -- a deleted product has no id any more; keep its sales under its title
         GROUP BY i.product_uid, CASE WHEN i.product_uid IS NULL THEN i.product_title END
         ORDER BY sales DESC, quantity DESC
         LIMIT 5`,
        [shopUid, win.cur_start],
      ),
    ]);

    const s = summaryRes.rows[0];
    const report: SalesReport = {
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
      })),
    };
    return NextResponse.json(report);
  } catch (err) {
    console.error("Error building sales report:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
