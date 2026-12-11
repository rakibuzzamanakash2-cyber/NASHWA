import { NextResponse } from "next/server";
import pool from "@/database/pool";
import { adminAuthMe } from "@/app/admin/lib/adminAuthMe";
import { sendNotification } from "@/lib/notify";
import { DEFAULT_RATE_SQL, percentText, rateSql, readPercent } from "@/lib/commission";
import { loadCommission } from "@/lib/commissionServer";

export async function GET() {
  const { admin } = await adminAuthMe();
  if (!admin) return NextResponse.json({ message: "Unauthorized admin access." }, { status: 401 });
  try {
    return NextResponse.json({ success: true, ...(await loadCommission()) });
  } catch (error) {
    console.error("commission GET error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}

const FEE_LINK = "/shop/dashboard";

// POST — { action: "default", percent } or { action: "shop", shopUid, percent | null, note? }
// null for a shop means "pay the default again".
export async function POST(request: Request) {
  if (request.headers.get("x-requested-with") !== "XMLHttpRequest") {
    return NextResponse.json({ message: "Security check failed." }, { status: 403 });
  }
  const { admin } = await adminAuthMe();
  if (!admin) return NextResponse.json({ message: "Unauthorized admin access." }, { status: 401 });

  let body: { action?: unknown; percent?: unknown; shopUid?: unknown; note?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid request." }, { status: 400 });
  }
  const note = typeof body.note === "string" ? body.note.trim().slice(0, 200) : "";

  const client = await pool.connect();
  try {
    if (body.action === "default") {
      const percent = readPercent(body.percent);
      if (percent === null) return NextResponse.json({ message: "Enter a rate from 0 to 50%" }, { status: 400 });
      await client.query("BEGIN");
      const old = await client.query(`SELECT ${DEFAULT_RATE_SQL}::float AS rate`);
      await client.query(
        `INSERT INTO platform_setting (key, value, updated_at) VALUES ('default_commission_percent', $1, NOW())
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
        [String(percent)],
      );
      await client.query(
        `INSERT INTO commission_change (shop_uid, old_percent, new_percent, changed_by, note) VALUES (NULL, $1, $2, $3, $4)`,
        [old.rows[0].rate, percent, admin.admin_uid, note || null],
      );
      // Shops on the default are told their fee changed
      const affected = await client.query(
        `SELECT owner_uid FROM shop WHERE status = 'approved' AND commission_percent IS NULL`,
      );
      await client.query("COMMIT");
      if (old.rows[0].rate !== percent) {
        for (const row of affected.rows) {
          await sendNotification({
            userUid: row.owner_uid,
            type: "commission_changed",
            title: "Nashwa fee changed",
            body: `Your Nashwa fee is now ${percentText(percent)} of the product total on new orders.`,
            link: FEE_LINK,
          });
        }
      }
      return NextResponse.json({ success: true, message: "Default rate saved." });
    }

    if (body.action === "shop") {
      if (typeof body.shopUid !== "string") return NextResponse.json({ message: "Invalid request." }, { status: 400 });
      const useDefault = body.percent === null;
      const percent = useDefault ? null : readPercent(body.percent);
      if (!useDefault && percent === null) return NextResponse.json({ message: "Enter a rate from 0 to 50%" }, { status: 400 });

      await client.query("BEGIN");
      const shopRes = await client.query(
        `SELECT owner_uid, shop_name, commission_percent::float AS old FROM shop WHERE shop_uid = $1 FOR UPDATE`,
        [body.shopUid],
      );
      const shop = shopRes.rows[0];
      if (!shop) {
        await client.query("ROLLBACK");
        return NextResponse.json({ message: "Shop not found" }, { status: 404 });
      }
      await client.query(`UPDATE shop SET commission_percent = $1 WHERE shop_uid = $2`, [percent, body.shopUid]);
      await client.query(
        `INSERT INTO commission_change (shop_uid, old_percent, new_percent, changed_by, note) VALUES ($1, $2, $3, $4, $5)`,
        [body.shopUid, shop.old, percent, admin.admin_uid, note || null],
      );
      const now = await client.query(`SELECT ${rateSql("s")}::float AS rate FROM shop s WHERE s.shop_uid = $1`, [body.shopUid]);
      await client.query("COMMIT");

      const rate = now.rows[0].rate as number;
      await sendNotification({
        userUid: shop.owner_uid,
        type: "commission_changed",
        title: "Nashwa fee changed",
        body: rate === 0
          ? "You pay no Nashwa fee on new orders."
          : `Your Nashwa fee is now ${percentText(rate)} of the product total on new orders.`,
        link: FEE_LINK,
      });
      return NextResponse.json({ success: true, message: "Rate saved.", rate });
    }

    return NextResponse.json({ message: "Invalid request." }, { status: 400 });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("commission POST error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  } finally {
    client.release();
  }
}
