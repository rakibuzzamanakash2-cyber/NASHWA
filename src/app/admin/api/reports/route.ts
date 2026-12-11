import { NextResponse } from "next/server";
import pool from "@/database/pool";
import { withTransaction } from "@/database/transaction";
import { adminAuthMe } from "@/app/admin/lib/adminAuthMe";
import { ModerationError, keepProduct, notifyDecision, terminateProduct } from "@/lib/productModeration";

// POST { report_uid, action: remove_post|dismiss } — answers a report by
// deciding about its product: every open report on that product closes too.
// (The reports page now uses /admin/api/products; this stays for older pages.)
export async function POST(request: Request) {
  if (request.headers.get("x-requested-with") !== "XMLHttpRequest") {
    return NextResponse.json({ message: "Security check failed." }, { status: 403 });
  }
  const { admin } = await adminAuthMe();
  if (!admin) return NextResponse.json({ message: "Unauthorized admin access." }, { status: 401 });

  try {
    const { report_uid, action } = await request.json();
    if (!report_uid || !action) return NextResponse.json({ message: "Missing required fields." }, { status: 400 });
    if (action !== "remove_post" && action !== "dismiss") {
      return NextResponse.json({ message: "Invalid action." }, { status: 400 });
    }

    const reportRes = await pool.query("SELECT product_uid FROM report WHERE report_uid = $1", [report_uid]);
    const productUid = reportRes.rows[0]?.product_uid;
    if (!productUid) return NextResponse.json({ message: "Report not found." }, { status: 404 });

    const reason = "It breaks Nashwa's rules.";
    const product = await withTransaction((client) =>
      action === "remove_post" ? terminateProduct(client, productUid, reason) : keepProduct(client, productUid),
    );
    await notifyDecision(action === "remove_post" ? "terminate" : "keep", product, reason);

    const actionTaken = action === "remove_post" ? "removed_post" : "dismissed";
    return NextResponse.json({ success: true, message: `Report resolved successfully with action: ${actionTaken}.` });
  } catch (error) {
    if (error instanceof ModerationError) return NextResponse.json({ message: error.message }, { status: error.status });
    console.error("Admin Reports POST error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
