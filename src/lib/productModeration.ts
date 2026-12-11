import type { PoolClient } from "pg";
import pool from "@/database/pool";
import { sendNotification } from "@/lib/notify";

import { REVIEW_THRESHOLD_FOR_DISPLAY } from "@/lib/productFilters";

// How many people must report a product before it is hidden for an admin to check
export const REVIEW_THRESHOLD = REVIEW_THRESHOLD_FOR_DISPLAY;

type Db = Pick<PoolClient, "query">;

/**
 * Hides a product once REVIEW_THRESHOLD different people have open reports on
 * it. Only verified accounts count, so a handful of throwaway sign-ups can't
 * take a competitor's product down. Returns true when it hid the product now.
 */
export async function holdIfReportedEnough(productUid: string, db: Db = pool): Promise<boolean> {
  const res = await db.query(
    `UPDATE product p
     SET status_before_review = p.status, status = 'under_review'
     WHERE p.product_uid = $1
       AND p.status IN ('active', 'event_pending')
       AND (SELECT COUNT(DISTINCT r.reporter_uid)
            FROM report r JOIN users u ON u.uid = r.reporter_uid AND u.is_verified
            WHERE r.product_uid = p.product_uid AND r.status = 'pending') >= $2
     RETURNING p.title, (SELECT owner_uid FROM shop WHERE shop_uid = p.shop_uid) AS owner_uid`,
    [productUid, REVIEW_THRESHOLD],
  );
  const hidden = res.rows[0];
  if (!hidden) return false;
  if (hidden.owner_uid) {
    await sendNotification({
      userUid: hidden.owner_uid,
      type: "product_under_review",
      title: "Product hidden for a check",
      body: `Several people reported "${hidden.title}", so it is hidden until Nashwa checks it.`,
      link: "/shop/dashboard?tab=posts",
    });
  }
  return true;
}

type Moderated = { title: string; ownerUid: string | null; reporters: string[] };

// The product, its seller, and everyone with an open report on it
async function loadForModeration(db: Db, productUid: string): Promise<Moderated & { status: string; statusBefore: string | null; removedBy: string | null } | null> {
  const res = await db.query(
    `SELECT p.title, p.status, p.status_before_review, p.removed_by, s.owner_uid,
            COALESCE((SELECT array_agg(DISTINCT r.reporter_uid) FROM report r
                      WHERE r.product_uid = p.product_uid AND r.status = 'pending'), '{}') AS reporters
     FROM product p JOIN shop s ON s.shop_uid = p.shop_uid
     WHERE p.product_uid = $1
     FOR UPDATE OF p`,
    [productUid],
  );
  const row = res.rows[0];
  if (!row) return null;
  return {
    title: row.title,
    status: row.status,
    statusBefore: row.status_before_review,
    removedBy: row.removed_by,
    ownerUid: row.owner_uid,
    reporters: row.reporters,
  };
}

export class ModerationError extends Error {
  constructor(message: string, readonly status = 400) {
    super(message);
  }
}

/** Takes a product off Nashwa for breaking the rules, and closes its reports. */
export async function terminateProduct(client: PoolClient, productUid: string, reason: string): Promise<Moderated> {
  const product = await loadForModeration(client, productUid);
  if (!product) throw new ModerationError("Product not found", 404);
  if (product.status === "removed") throw new ModerationError("This product is already off Nashwa.", 409);
  await client.query(
    `UPDATE product
     SET status = 'removed', removed_by = 'admin', removed_reason = $2, removed_at = NOW(), status_before_review = NULL
     WHERE product_uid = $1`,
    [productUid, reason],
  );
  await client.query(
    `UPDATE report SET status = 'resolved', action_taken = 'removed_post' WHERE product_uid = $1 AND status = 'pending'`,
    [productUid],
  );
  // Gone from any event it was waiting for
  await client.query(`UPDATE event_product SET status = 'rejected', reviewed_at = NOW() WHERE product_uid = $1 AND status = 'pending'`, [productUid]);
  return product;
}

/** Closes a product's reports as fine, and shows it again if reports had hidden it. */
export async function keepProduct(client: PoolClient, productUid: string): Promise<Moderated> {
  const product = await loadForModeration(client, productUid);
  if (!product) throw new ModerationError("Product not found", 404);
  if (product.status === "under_review") {
    await client.query(
      `UPDATE product SET status = COALESCE(status_before_review, 'active'), status_before_review = NULL WHERE product_uid = $1`,
      [productUid],
    );
  }
  await client.query(
    `UPDATE report SET status = 'resolved', action_taken = 'dismissed' WHERE product_uid = $1 AND status = 'pending'`,
    [productUid],
  );
  return product;
}

/** Brings back a product an admin terminated by mistake. A product its seller deleted stays deleted. */
export async function restoreProduct(client: PoolClient, productUid: string): Promise<Moderated> {
  const product = await loadForModeration(client, productUid);
  if (!product) throw new ModerationError("Product not found", 404);
  if (product.status !== "removed" || product.removedBy !== "admin") {
    throw new ModerationError("Only a product Nashwa took down can be brought back.", 409);
  }
  await client.query(
    `UPDATE product SET status = 'active', removed_by = NULL, removed_reason = NULL, removed_at = NULL WHERE product_uid = $1`,
    [productUid],
  );
  return product;
}

// Tells the seller and the people who reported what the admin decided
export async function notifyDecision(action: "terminate" | "keep" | "restore", product: Moderated, reason?: string) {
  const sends: Promise<unknown>[] = [];
  if (product.ownerUid) {
    if (action === "terminate") {
      sends.push(sendNotification({
        userUid: product.ownerUid,
        type: "report_action_seller",
        title: "Product removed",
        body: `Nashwa removed "${product.title}". Reason: ${reason}`,
        link: "/shop/dashboard?tab=posts",
      }));
    } else if (action === "restore") {
      sends.push(sendNotification({
        userUid: product.ownerUid,
        type: "product_restored",
        title: "Product is back",
        body: `"${product.title}" is showing on Nashwa again.`,
        link: "/shop/dashboard?tab=posts",
      }));
    }
  }
  if (action !== "restore") {
    for (const reporter of product.reporters) {
      sends.push(sendNotification({
        userUid: reporter,
        type: "report_action_reporter",
        title: action === "terminate" ? "Thanks for your report" : "Report checked",
        body: action === "terminate"
          ? `We removed "${product.title}" you reported.`
          : `We checked "${product.title}". It follows Nashwa's rules, so it stays up.`,
        link: "/notifications",
      }));
    }
  }
  await Promise.allSettled(sends);
}
