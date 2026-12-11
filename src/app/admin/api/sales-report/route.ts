import { NextRequest, NextResponse } from "next/server";
import pool from "@/database/pool";
import { adminAuthMe } from "@/app/admin/lib/adminAuthMe";
import { toReportRange } from "@/lib/salesReport";
import { buildPlatformExtras, buildSalesReport } from "@/lib/salesReportServer";

// GET ?range=7d|30d|12m — the whole site's sales, for the admin.
// GET ?shopUid=…&range=… — one shop's report, the same one its owner sees.
export async function GET(req: NextRequest) {
  const { admin } = await adminAuthMe();
  if (!admin) return NextResponse.json({ error: "Unauthorized admin access." }, { status: 401 });

  const range = toReportRange(req.nextUrl.searchParams.get("range"));
  const shopUid = req.nextUrl.searchParams.get("shopUid");

  try {
    if (shopUid) {
      const shop = await pool.query("SELECT 1 FROM shop WHERE shop_uid = $1", [shopUid]);
      if (!shop.rowCount) return NextResponse.json({ error: "Shop not found" }, { status: 404 });
      return NextResponse.json(await buildSalesReport(shopUid, range));
    }
    const [report, platform] = await Promise.all([buildSalesReport(null, range), buildPlatformExtras(range)]);
    return NextResponse.json({ ...report, platform });
  } catch (err) {
    console.error("Error building admin sales report:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
