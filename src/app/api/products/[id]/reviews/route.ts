import { NextRequest, NextResponse } from "next/server";
import pool from "@/database/pool";
import { withTransaction } from "@/database/transaction";
import { authMe } from "@/app/(authentication)/lib/authMe";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const reviewsRes = await pool.query(
      `SELECT r.review_uid, r.rating, r.review_text, r.created_at,
              u.username, u.profile_photo_url
       FROM product_review r
       JOIN users u ON u.uid = r.user_uid
       WHERE r.product_uid = $1
       ORDER BY r.created_at DESC`,
      [id]
    );

    return NextResponse.json({ success: true, reviews: reviewsRes.rows });
  } catch (err) {
    console.error("Error fetching reviews:", err);
    return NextResponse.json(
      { success: false, error: "Failed to fetch reviews" },
      { status: 500 }
    );
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: productUid } = await params;
  const { user } = await authMe();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { rating, reviewText } = await req.json();
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return NextResponse.json({ error: "Invalid rating" }, { status: 400 });
    }
    if (reviewText != null && (typeof reviewText !== "string" || reviewText.trim().length > 1000)) {
      return NextResponse.json({ error: "A review can be at most 1000 characters" }, { status: 400 });
    }

    // A shop owner can't review their own products
    const ownProduct = await pool.query(
      `SELECT 1 FROM product p JOIN shop s ON s.shop_uid = p.shop_uid
       WHERE p.product_uid = $1 AND s.owner_uid = $2`,
      [productUid, user.uid]
    );
    if ((ownProduct.rowCount ?? 0) > 0) {
      return NextResponse.json({ error: "You can't review your own product." }, { status: 403 });
    }

    const bought = await pool.query(
      `SELECT 1 FROM order_request o
       JOIN order_request_item i ON i.order_uid = o.order_uid
       WHERE o.buyer_uid = $1 AND i.product_uid = $2 AND o.status = 'completed'
       LIMIT 1`,
      [user.uid, productUid]
    );
    if (bought.rowCount === 0) {
      return NextResponse.json(
        { error: "You can review a product after your order is completed." },
        { status: 403 }
      );
    }

    const reviewUid = crypto.randomUUID();

    await withTransaction(async (client) => {
      // 1. Insert review
      await client.query(
        `INSERT INTO product_review (review_uid, product_uid, user_uid, rating, review_text)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (product_uid, user_uid) 
         DO UPDATE SET rating = EXCLUDED.rating, review_text = EXCLUDED.review_text`,
        [reviewUid, productUid, user.uid, rating, reviewText?.trim() || null]
      );

      // 2. Update product avg_rating
      await client.query(
        `UPDATE product 
         SET avg_rating = (
           SELECT COALESCE(AVG(rating), 0)::NUMERIC(3,2) 
           FROM product_review 
           WHERE product_uid = $1
         )
         WHERE product_uid = $1`,
        [productUid]
      );

      // 3. Update shop avg_rating
      await client.query(
        `UPDATE shop 
         SET avg_rating = (
           SELECT COALESCE(AVG(avg_rating), 0)::NUMERIC(3,2) 
           FROM product 
           WHERE shop_uid = (SELECT shop_uid FROM product WHERE product_uid = $1)
             AND avg_rating > 0
         )
         WHERE shop_uid = (SELECT shop_uid FROM product WHERE product_uid = $1)`,
        [productUid]
      );
    });

    return NextResponse.json({ success: true, message: "Review submitted successfully!" });
  } catch (err) {
    console.error("Error submitting review:", err);
    return NextResponse.json(
      { success: false, error: "Failed to submit review" },
      { status: 500 }
    );
  }
}
