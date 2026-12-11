import { NextResponse } from "next/server";
import pool from "@/database/pool";
import { adminAuthMe } from "@/app/admin/lib/adminAuthMe";

// POST — ends this admin's login on every device, this one included
export async function POST(request: Request) {
  if (request.headers.get("x-requested-with") !== "XMLHttpRequest") {
    return NextResponse.json({ message: "Security check failed." }, { status: 403 });
  }
  const { admin } = await adminAuthMe();
  if (!admin) {
    return NextResponse.json({ message: "Unauthorized admin access." }, { status: 401 });
  }

  try {
    await pool.query(
      "UPDATE users SET admin_token_version = admin_token_version + 1 WHERE uid = $1 AND role = 'admin'",
      [admin.admin_uid],
    );
    const response = NextResponse.json({
      success: true,
      message: "Logged out on all devices.",
      redirect: "/admin/login",
    });
    response.cookies.delete("admin-token");
    return response;
  } catch (error) {
    console.error("Admin log out everywhere error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
