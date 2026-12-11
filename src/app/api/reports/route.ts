import { NextRequest, NextResponse } from "next/server";
import pool from "@/database/pool";
import { authMe } from "@/app/(authentication)/lib/authMe";

// POST — submit a report
export async function POST(req: NextRequest) {
  const { user } = await authMe();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { productUid, reason } = await req.json();
    if (typeof productUid !== "string" || typeof reason !== "string" || !reason.trim()) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }
    if (reason.trim().length > 500) {
      return NextResponse.json({ error: "Please keep the reason under 500 characters" }, { status: 400 });
    }

    // One open report per person per product is enough for the admins
    const open = await pool.query(
      `SELECT 1 FROM report WHERE reporter_uid = $1 AND product_uid = $2 AND status = 'pending'`,
      [user.uid, productUid]
    );
    if ((open.rowCount ?? 0) > 0) {
      return NextResponse.json({ success: true, message: "You already reported this. Our team will check it." });
    }

    const reportUid = crypto.randomUUID();
    await pool.query(`
      INSERT INTO report (report_uid, reporter_uid, product_uid, reason)
      VALUES ($1, $2, $3, $4)
    `, [reportUid, user.uid, productUid, reason.trim()]);

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Report error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
