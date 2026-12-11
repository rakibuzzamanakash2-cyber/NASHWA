import { NextRequest, NextResponse } from "next/server";
import pool from "@/database/pool";
import { authMe } from "@/app/(authentication)/lib/authMe";
import { toReportRange } from "@/lib/salesReport";
import { buildSalesReport } from "@/lib/salesReportServer";

// GET ?shopUid=…&range=7d|30d|12m — the owner's sales report
export async function GET(req: NextRequest) {
  const { user } = await authMe();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const shopUid = req.nextUrl.searchParams.get("shopUid");
  if (!shopUid) return NextResponse.json({ error: "Shop UID required" }, { status: 400 });
  const range = toReportRange(req.nextUrl.searchParams.get("range"));

  try {
    const shopRes = await pool.query("SELECT owner_uid FROM shop WHERE shop_uid = $1", [shopUid]);
    const shop = shopRes.rows[0];
    if (!shop) return NextResponse.json({ error: "Shop not found" }, { status: 404 });
    if (shop.owner_uid !== user.uid) {
      return NextResponse.json({ error: "Unauthorized shop access" }, { status: 403 });
    }
    return NextResponse.json(await buildSalesReport(shopUid, range));
  } catch (err) {
    console.error("Error building sales report:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
