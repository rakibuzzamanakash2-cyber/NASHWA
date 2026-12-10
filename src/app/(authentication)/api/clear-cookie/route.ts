import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { siteUrl } from "@/lib/siteUrl";

export async function GET(request: Request) {
  const cookieStore = await cookies();

  // The admin panel has its own login cookie
  if (new URL(request.url).searchParams.get("admin")) {
    cookieStore.delete("admin-token");
    return NextResponse.redirect(siteUrl("/admin/login"));
  }

  cookieStore.delete("auth-intent-token");
  cookieStore.delete("access-token");
  cookieStore.delete("refresh-token");

  return NextResponse.redirect(siteUrl("/"));
}
