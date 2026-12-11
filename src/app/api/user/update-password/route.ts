import { NextResponse } from "next/server";
import pool from "@/database/pool";
import { withTransaction } from "@/database/transaction";
import { authMe } from "@/app/(authentication)/lib/authMe";
import bcrypt from "bcryptjs";
import { takeRequest, TOO_MANY_LOGINS } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    if (request.headers.get("x-requested-with") !== "XMLHttpRequest") {
      return NextResponse.json({ message: "Security check failed." }, { status: 403 });
    }

    const { user } = await authMe();
    if (!user) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { currentPassword, newPassword } = await request.json();

    if (!newPassword || newPassword.length < 6) {
      return NextResponse.json({ message: "Password must be at least 6 characters long." }, { status: 400 });
    }

    // 1. Fetch user's current password hash
    const userRes = await pool.query("SELECT password_hash FROM users WHERE uid = $1", [user.uid]);
    if (userRes.rowCount === 0) {
      return NextResponse.json({ message: "User not found." }, { status: 404 });
    }

    const dbHash = userRes.rows[0].password_hash;

    // 2. If a password exists, verify current password
    if (dbHash) {
      if (!currentPassword) {
        return NextResponse.json({ message: "Current password is required." }, { status: 400 });
      }
      if (!takeRequest(`password:${user.uid}`, 5, 15)) {
        return NextResponse.json({ message: TOO_MANY_LOGINS }, { status: 429 });
      }
      const isMatch = await bcrypt.compare(currentPassword, dbHash);
      if (!isMatch) {
        return NextResponse.json({ message: "Incorrect current password." }, { status: 400 });
      }
    }

    // 3. Hash and update
    const hashed = await bcrypt.hash(newPassword, 12);
    await withTransaction(async (client) => {
      await client.query(
        "UPDATE users SET password_hash = $1, admin_token_version = admin_token_version + 1 WHERE uid = $2",
        [hashed, user.uid],
      );
      await client.query(
        "UPDATE session SET is_revoked = TRUE WHERE user_uid = $1 AND session_id <> $2",
        [user.uid, user.sessionId],
      );
    });

    return NextResponse.json({
      success: true,
      message: "Password updated. You were logged out on your other devices.",
    });
  } catch (error) {
    console.error("Update password error:", error);
    return NextResponse.json({ message: "Internal server error." }, { status: 500 });
  }
}
