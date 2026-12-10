import { cookies } from "next/headers";
import { verifyJWT } from "./jwtUtils";

export type OTPPurpose = "verify-account" | "password-reset";

export type AuthIntent = {
  email: string;
  uid: string;
  purpose: string;
};

// The email, user and purpose of a login step come only from the signed
// cookie that the server set earlier, never from the request body.
export async function getAuthIntent(
  allowedPurposes: string[],
): Promise<AuthIntent | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("auth-intent-token")?.value;
  if (!token) return null;

  const payload = await verifyJWT(token);
  if (
    !payload ||
    typeof payload.email !== "string" ||
    typeof payload.uid !== "string" ||
    typeof payload.purpose !== "string" ||
    !allowedPurposes.includes(payload.purpose)
  ) {
    return null;
  }

  return { email: payload.email, uid: payload.uid, purpose: payload.purpose };
}
