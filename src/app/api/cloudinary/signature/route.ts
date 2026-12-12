import { NextRequest, NextResponse } from "next/server";
import { generateSignature } from "@/lib/cloudinary";
import { features, UPLOADS_OFF } from "@/lib/features";
import { authMe } from "@/app/(authentication)/lib/authMe";
import { adminAuthMe } from "@/app/admin/lib/adminAuthMe";

// Public images only. ID documents use /api/cloudinary/document.
const USER_FOLDERS = [
  "nashwa_uploads",
  "nashwa_products",
  "nashwa_events",
  "nashwa_user_profiles",
  "nashwa_profile_photos",
  "nashwa_shop_covers",
  "nashwa_shop_profiles",
  "nashwa_chat",
  "nashwa_community",
];
const ADMIN_FOLDERS = ["events", "universities"];

export async function POST(req: NextRequest) {
  const { folder = "nashwa_uploads" } = await req.json().catch(() => ({}));

  const { admin } = await adminAuthMe();
  const { user } = await authMe();
  if (!user && !admin) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const allowed =
    (user && USER_FOLDERS.includes(folder)) || (admin && ADMIN_FOLDERS.includes(folder));
  if (!allowed) {
    return NextResponse.json({ message: "You can't upload here" }, { status: 403 });
  }

  if (!features.uploads()) {
    return NextResponse.json({ message: UPLOADS_OFF }, { status: 503 });
  }

  return NextResponse.json(generateSignature({ folder }));
}
