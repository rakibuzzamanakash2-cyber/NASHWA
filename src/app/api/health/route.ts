import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// The host calls this to see that the server is running
export function GET() {
  return NextResponse.json({ ok: true });
}
