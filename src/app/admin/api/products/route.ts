import { NextRequest, NextResponse } from "next/server";
import pool from "@/database/pool";
import { withTransaction } from "@/database/transaction";
import { adminAuthMe } from "@/app/admin/lib/adminAuthMe";
import {
  ModerationError,
  keepProduct,
  notifyDecision,
  restoreProduct,
  terminateProduct,
} from "@/lib/productModeration";
import { PRODUCT_FILTERS, type ProductFilter } from "@/lib/productFilters";


// GET ?q=…&filter=all|reported|review|removed — find any product on Nashwa
export async function GET(req: NextRequest) {
  const { admin } = await adminAuthMe();
  if (!admin) return NextResponse.json({ error: "Unauthorized admin access." }, { status: 401 });

  const q = (req.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 100);
  const raw = req.nextUrl.searchParams.get("filter");
  const filter: ProductFilter = PRODUCT_FILTERS.includes(raw as ProductFilter) ? (raw as ProductFilter) : "all";

  try {
    const res = await pool.query(
      `SELECT * FROM (
         SELECT p.product_uid, p.title, p.price, p.status, p.removed_by, p.removed_reason, p.removed_at, p.created_at,
                s.shop_uid, s.shop_name,
                (SELECT image_url FROM product_image WHERE product_uid = p.product_uid ORDER BY position, id LIMIT 1) AS image,
                (SELECT COUNT(*) FROM report r WHERE r.product_uid = p.product_uid AND r.status = 'pending')::int AS open_reports,
                (SELECT COUNT(*) FROM report r WHERE r.product_uid = p.product_uid)::int AS all_reports
         FROM product p
         JOIN shop s ON s.shop_uid = p.shop_uid
         -- a product its seller deleted is not Nashwa's to manage
         WHERE NOT (p.status = 'removed' AND p.removed_by = 'owner')
           AND ($1 = '' OR p.title ILIKE '%' || $1 || '%' OR s.shop_name ILIKE '%' || $1 || '%')
       ) x
       WHERE CASE $2
               WHEN 'reported' THEN x.all_reports > 0
               WHEN 'review' THEN x.status = 'under_review'
               WHEN 'removed' THEN x.status = 'removed'
               ELSE TRUE END
       ORDER BY CASE WHEN $2 = 'reported' THEN x.open_reports END DESC NULLS LAST,
                CASE WHEN $2 = 'reported' THEN x.all_reports END DESC NULLS LAST,
                CASE WHEN $2 = 'removed' THEN x.removed_at END DESC NULLS LAST,
                x.created_at DESC
       LIMIT 60`,
      [q.replace(/[\\%_]/g, (c) => `\\${c}`), filter],
    );
    return NextResponse.json({ products: res.rows });
  } catch (err) {
    console.error("Admin products GET error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// POST { productUid, action: terminate|keep|restore, reason? }
export async function POST(req: NextRequest) {
  if (req.headers.get("x-requested-with") !== "XMLHttpRequest") {
    return NextResponse.json({ error: "Security check failed." }, { status: 403 });
  }
  const { admin } = await adminAuthMe();
  if (!admin) return NextResponse.json({ error: "Unauthorized admin access." }, { status: 401 });

  let body: { productUid?: unknown; action?: unknown; reason?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const { productUid, action } = body;
  const reason = typeof body.reason === "string" ? body.reason.trim() : "";
  if (typeof productUid !== "string" || !["terminate", "keep", "restore"].includes(action as string)) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (action === "terminate" && !reason) {
    return NextResponse.json({ error: "Write why the product is removed. The seller sees it." }, { status: 400 });
  }
  if (reason.length > 300) {
    return NextResponse.json({ error: "Please keep the reason under 300 characters" }, { status: 400 });
  }

  try {
    const product = await withTransaction((client) =>
      action === "terminate"
        ? terminateProduct(client, productUid, reason)
        : action === "keep"
          ? keepProduct(client, productUid)
          : restoreProduct(client, productUid),
    );
    await notifyDecision(action as "terminate" | "keep" | "restore", product, reason);
    return NextResponse.json({ success: true });
  } catch (err) {
    if (err instanceof ModerationError) return NextResponse.json({ error: err.message }, { status: err.status });
    console.error("Admin products POST error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
