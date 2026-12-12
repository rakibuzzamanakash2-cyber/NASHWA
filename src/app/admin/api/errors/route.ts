import { NextResponse } from "next/server";
import prisma from "@/database/prisma";
import { adminAuthMe } from "@/app/admin/lib/adminAuthMe";

// POST { fingerprint, fixed: boolean } — mark an error fixed, or open it again.
// A fixed error that happens again opens by itself and emails the admins.
export async function POST(request: Request) {
  if (request.headers.get("x-requested-with") !== "XMLHttpRequest") {
    return NextResponse.json({ message: "Security check failed." }, { status: 403 });
  }
  const { admin } = await adminAuthMe();
  if (!admin) return NextResponse.json({ message: "Unauthorized admin access." }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  if (typeof body?.fingerprint !== "string" || typeof body?.fixed !== "boolean") {
    return NextResponse.json({ message: "Invalid action." }, { status: 400 });
  }
  try {
    const res = await prisma.siteError.updateMany({
      where: { fingerprint: body.fingerprint },
      data: { fixed_at: body.fixed ? new Date() : null },
    });
    if (!res.count) return NextResponse.json({ message: "Not found" }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Admin errors POST error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
