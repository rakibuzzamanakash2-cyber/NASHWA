import { NextRequest, NextResponse } from "next/server";
import { authMe } from "@/app/(authentication)/lib/authMe";
import { signDocumentUpload } from "@/lib/privateDocuments";
import { takeRequest } from "@/lib/rateLimit";

// POST — permission to upload one private ID document
export async function POST(req: NextRequest) {
  const { user } = await authMe();
  if (!user) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const { kind } = await req.json().catch(() => ({ kind: null }));
  if (kind !== "nid" && kind !== "sid") {
    return NextResponse.json({ message: "Invalid document type" }, { status: 400 });
  }
  if (!process.env.CLOUDINARY_API_SECRET) {
    return NextResponse.json({ message: "Uploads are not set up" }, { status: 500 });
  }
  if (!takeRequest(`document:${user.uid}`, 10, 60)) {
    return NextResponse.json({ message: "Too many uploads. Please try again later." }, { status: 429 });
  }
  return NextResponse.json(signDocumentUpload(kind, user.uid));
}
