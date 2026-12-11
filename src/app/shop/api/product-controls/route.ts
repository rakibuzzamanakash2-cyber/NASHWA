import { NextResponse } from "next/server";
import pool from "@/database/pool";
import { authMe } from "@/app/(authentication)/lib/authMe";
import { readStock } from "@/lib/shopControls";

// POST — the seller hides or shows a product, or sets how many are left.
// Body: { productUid, action: "hide" | "show" | "stock", stock?: number | null }
export async function POST(request: Request) {
  if (request.headers.get("x-requested-with") !== "XMLHttpRequest") {
    return NextResponse.json({ error: "Security check failed." }, { status: 403 });
  }
  const { user, activeShopUid } = await authMe();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!activeShopUid) return NextResponse.json({ error: "Open your shop first" }, { status: 403 });

  let body: { productUid?: unknown; action?: unknown; stock?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const { productUid, action } = body;
  if (typeof productUid !== "string" || !["hide", "show", "stock"].includes(action as string)) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    const found = await pool.query(
      `SELECT p.status FROM product p JOIN shop s ON s.shop_uid = p.shop_uid
       WHERE p.product_uid = $1 AND p.shop_uid = $2 AND s.owner_uid = $3`,
      [productUid, activeShopUid, user.uid],
    );
    const status = found.rows[0]?.status;
    // Deleted, taken down or under a check: these controls don't apply
    if (status !== "active" && status !== "hidden") {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    if (action === "stock") {
      const read = readStock(body.stock);
      if (!read.ok) return NextResponse.json({ error: "Stock must be a whole number from 0" }, { status: 400 });
      await pool.query(`UPDATE product SET stock_count = $1 WHERE product_uid = $2`, [read.stock, productUid]);
      return NextResponse.json({ success: true, stock: read.stock });
    }

    const next = action === "hide" ? "hidden" : "active";
    await pool.query(`UPDATE product SET status = $1 WHERE product_uid = $2`, [next, productUid]);
    return NextResponse.json({ success: true, status: next });
  } catch (err) {
    console.error("product-controls error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
