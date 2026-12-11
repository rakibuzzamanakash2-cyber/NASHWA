import { siteUrl } from "@/lib/siteUrl";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";
import { LANG_COOKIE, LANG_COOKIE_AGE, LANG_HEADER, LANG_PARAM } from "@/i18n/types";

const secret = new TextEncoder().encode(process.env.JWT_SECRET!);

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon.ico") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/admin/api") ||
    pathname.startsWith("/shop/api")
  ) {
    return;
  }

  const adminToken = request.cookies.get("admin-token")?.value;
  let isAdminAuthenticated = false;

  if (adminToken) {
    try {
      const decodedAdmin = await jwtVerify(adminToken, secret);
      isAdminAuthenticated = !!decodedAdmin;
    } catch {}
  }

  if (isAdminAuthenticated) {
    if (pathname === "/admin/login" || !pathname.startsWith("/admin")) {
      return NextResponse.redirect(siteUrl("/admin/dashboard"));
    }
  } else {
    if (pathname.startsWith("/admin") && pathname !== "/admin/login") {
      return NextResponse.redirect(siteUrl("/admin/login"));
    }
  }

  const accessToken = request.cookies.get("access-token")?.value;
  const refreshToken = request.cookies.get("refresh-token")?.value;

  let payload: { activeShopUid?: string | null; [claim: string]: unknown } | null = null;

  try {
    const availableToken = accessToken || refreshToken;

    if (availableToken) {
      const decoded = await jwtVerify(availableToken, secret);
      payload = decoded.payload;
    }
  } catch {}

  const isAuthenticated = !!payload;
  const activeShopUid = payload?.activeShopUid;

  const authRoutes = [
    "/email",
    "/password",
    "/registration",
    "/proceed",
    "/forgot-password",
    "/otp-verification",
    "/change-password",
  ];
  const protectedRoutes = ["/profile", "/shop/dashboard", "/shop/create-shop"];

  const isAuthRoute = authRoutes.some((route) => pathname.startsWith(route));
  const isProtectedRoute = protectedRoutes.some((route) =>
    pathname.startsWith(route),
  );

  if (isProtectedRoute && !isAuthenticated) {
    return NextResponse.redirect(siteUrl("/email"));
  }

  if (isAuthenticated) {
    if (isAuthRoute) {
      const destination = activeShopUid ? "/shop/dashboard" : "/";
      return NextResponse.redirect(siteUrl(destination));
    }

    if (pathname === "/" && activeShopUid) {
      return NextResponse.redirect(siteUrl("/shop/dashboard"));
    }
  }

  return withLinkLanguage(request);
}

// A link with ?lang=bn (or en) opens in that language. Someone who already
// picked a language keeps theirs; anyone else (a first visit, or Facebook and
// WhatsApp fetching a preview) gets the link's language, and it is remembered.
function withLinkLanguage(request: NextRequest) {
  const wanted = request.nextUrl.searchParams.get(LANG_PARAM);
  if (wanted !== "en" && wanted !== "bn") return;
  if (request.cookies.get(LANG_COOKIE)?.value) return;

  const headers = new Headers(request.headers);
  headers.set(LANG_HEADER, wanted);
  const response = NextResponse.next({ request: { headers } });
  response.cookies.set(LANG_COOKIE, wanted, { path: "/", maxAge: LANG_COOKIE_AGE, sameSite: "lax" });
  return response;
}
