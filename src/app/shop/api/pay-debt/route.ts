import { NextRequest, NextResponse } from "next/server";
import pool from "@/database/pool";
import { authMe } from "@/app/(authentication)/lib/authMe";
import { PAYMENT_METHODS } from "@/lib/platformFees";

// POST — the owner reports a platform fee payment. The debt is only reduced
// after an admin checks the transaction.
export async function POST(req: NextRequest) {
  const { user } = await authMe();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { shopUid, amount, method, reference } = await req.json();
    const paid = Math.round(Number(amount) * 100) / 100;
    const transactionId = typeof reference === "string" ? reference.trim() : "";

    if (!shopUid || !PAYMENT_METHODS.includes(method)) {
      return NextResponse.json({ error: "Choose how you paid" }, { status: 400 });
    }
    if (transactionId.length < 4 || transactionId.length > 100) {
      return NextResponse.json({ error: "Enter the transaction ID" }, { status: 400 });
    }

    const shopRes = await pool.query(
      `SELECT owner_uid, platform_debt FROM shop WHERE shop_uid = $1`,
      [shopUid],
    );
    const shop = shopRes.rows[0];
    if (!shop) return NextResponse.json({ error: "Shop not found" }, { status: 404 });
    if (shop.owner_uid !== user.uid) {
      return NextResponse.json({ error: "Unauthorized shop access" }, { status: 403 });
    }
    if (!Number.isFinite(paid) || paid <= 0 || paid > Number(shop.platform_debt)) {
      return NextResponse.json(
        { error: `Enter an amount between 1 and ${shop.platform_debt}` },
        { status: 400 },
      );
    }

    await pool.query(
      `INSERT INTO platform_payment (payment_uid, shop_uid, amount, method, reference)
       VALUES ($1, $2, $3, $4, $5)`,
      [crypto.randomUUID(), shopUid, paid, method, transactionId],
    );

    return NextResponse.json({
      success: true,
      message: "Payment sent for checking. Your balance updates once an admin approves it.",
    });
  } catch (err) {
    // 23505: one waiting payment per shop, and each transaction ID only once
    if ((err as { code?: string }).code === "23505") {
      return NextResponse.json(
        { error: "You already have a payment waiting, or this transaction ID was used before." },
        { status: 409 },
      );
    }
    console.error("Error reporting platform payment:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
