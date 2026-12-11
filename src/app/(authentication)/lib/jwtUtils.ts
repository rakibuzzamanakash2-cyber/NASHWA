import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import { NextResponse } from "next/server";

const secret = new TextEncoder().encode(process.env.JWT_SECRET!);

// What our tokens carry. Each kind of token uses some of these.
export type TokenPayload = JWTPayload & {
  uid?: string;
  sessionId?: string;
  activeShopUid?: string | null;
  admin_uid?: string;
  // Admin logins only: must match users.admin_token_version
  tv?: number;
  email?: string;
  purpose?: string;
};

export async function issueJWT(payload: TokenPayload, expiresIn: string) {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(secret);
}

export async function verifyJWT(token: string) {
  try {
    const { payload } = await jwtVerify<TokenPayload>(token, secret);
    return payload;
  } catch {
    return null;
  }
}

export function setTokenCookie(
  response: NextResponse, 
  name: string, 
  token: string, 
  maxAgeInSeconds: number
) {
  response.cookies.set(name, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: maxAgeInSeconds,
    path: "/",
  });
}
