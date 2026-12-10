"use server";

import pool from "@/database/pool";
import { authMe } from "@/app/(authentication)/lib/authMe";
import clearCookie from "@/app/(authentication)/lib/clearCookie";

export async function logout() {
  try {
    const { user } = await authMe();

    if (user?.sessionId) {
      await pool.query(
        "UPDATE session SET is_revoked = TRUE WHERE session_id = $1 AND user_uid = $2",
        [user.sessionId, user.uid],
      );
    }
  } catch (error) {
    return {
      success: false,
      message: "Failed to Logout: auth error.",
    };
  }

  await clearCookie();

  return {
    success: true,
    message: "Logged out successfully",
  };
}
