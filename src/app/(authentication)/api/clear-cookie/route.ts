import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const cookieStore = await cookies();
  const base = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";

  // The admin panel has its own login cookie
  if (new URL(request.url).searchParams.get("admin")) {
    cookieStore.delete("admin-token");
    return NextResponse.redirect(new URL("/admin/login", base));
  }

  cookieStore.delete("auth-intent-token");
  cookieStore.delete("access-token");
  cookieStore.delete("refresh-token");

  return NextResponse.redirect(new URL("/", base));
}
