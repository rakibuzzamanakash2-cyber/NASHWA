import { NextRequest, NextResponse } from "next/server";
import { recordError } from "@/lib/errorLog";
import { takeRequest } from "@/lib/rateLimit";

// POST { message, stack?, digest?, path } — a page crashed in a visitor's
// browser. Saved like server errors; limited so nobody can flood the list.
export async function POST(req: NextRequest) {
  if (req.headers.get("x-requested-with") !== "XMLHttpRequest") {
    return NextResponse.json({ error: "Security check failed." }, { status: 403 });
  }
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!takeRequest(`client-error:${ip}`, 10, 10)) {
    return NextResponse.json({ ok: true });
  }

  const body = await req.json().catch(() => null);
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (!message) return NextResponse.json({ ok: true });

  await recordError({
    source: "browser",
    message: message.slice(0, 1000),
    stack: typeof body.stack === "string" ? body.stack.slice(0, 4000) : null,
    route: typeof body.path === "string" ? body.path.slice(0, 300) : null,
    digest: typeof body.digest === "string" ? body.digest.slice(0, 100) : null,
  });
  return NextResponse.json({ ok: true });
}
