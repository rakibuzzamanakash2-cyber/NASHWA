import { NextResponse } from "next/server";
import { authMe } from "@/app/(authentication)/lib/authMe";
import { realtimeEnabled, tokenRequestFor } from "@/lib/realtime";

export const dynamic = "force-dynamic";

// GET — a short-lived Ably token for the signed-in person. It only lets them
// listen to their own channel and to public product channels.
export async function GET() {
  if (!realtimeEnabled()) return NextResponse.json({ enabled: false });
  const { user } = await authMe();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tokenRequest = await tokenRequestFor(user.uid);
  return NextResponse.json(tokenRequest, { headers: { "Cache-Control": "no-store" } });
}
