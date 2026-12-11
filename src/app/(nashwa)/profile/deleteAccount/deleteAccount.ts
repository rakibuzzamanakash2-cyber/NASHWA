"use server";

import pool from "@/database/pool";
import { authMe } from "@/app/(authentication)/lib/authMe";
import clearCookie from "@/app/(authentication)/lib/clearCookie";

export async function deleteAccount() {
  try {
    const { user } = await authMe();

    if (!user) {
      return {
        success: false,
        message: "Failed to delete account: auth error.",
      };
    }

    // Deleting the account also deletes its shops and their orders, so a
    // seller first has to finish open orders and pay what the shop owes
    const blockers = await pool.query(
      `SELECT
         COALESCE(SUM(platform_debt), 0)::numeric AS debt,
         (SELECT COUNT(*)::int FROM order_request o JOIN shop s2 ON s2.shop_uid = o.shop_uid
          WHERE s2.owner_uid = $1 AND o.status IN ('pending', 'confirmed')) AS open_orders
       FROM shop WHERE owner_uid = $1`,
      [user.uid]
    );
    const { debt, open_orders } = blockers.rows[0];
    if (Number(debt) > 0) {
      return {
        success: false,
        message: `Your shop owes ৳${Number(debt).toFixed(0)} in platform fees. Please pay it before deleting your account.`,
      };
    }
    if (open_orders > 0) {
      return {
        success: false,
        message: "Your shop has open orders. Deliver or cancel them before deleting your account.",
      };
    }
    if (user.role === "admin") {
      return { success: false, message: "An admin account can't be deleted here." };
    }

    await pool.query("DELETE FROM users WHERE uid = $1", [user.uid]);

    await clearCookie();
    return {
      success: true,
      message: "Account permanently deleted.",
    };
  } catch (error) {
    console.error("Delete account error:", error);
    return {
      success: false,
      message: "Failed to delete account.",
    };
  }
}
