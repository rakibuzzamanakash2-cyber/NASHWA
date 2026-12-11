"use server";

import pool from "@/database/pool";
import { authMe } from "@/app/(authentication)/lib/authMe";
import { revalidatePath } from "next/cache";
import { emailCheck } from "@/app/(authentication)/lib/inputValidation";
import { isSocialLink, tooLong } from "@/lib/inputRules";

export async function updateShopBio(shopUid: string, bio: string) {
  const { user } = await authMe();
  if (!user) {
    return { success: false, error: "Unauthorized" };
  }
  if (typeof bio !== "string" || bio.trim().length > 500) {
    return { success: false, error: "About can be at most 500 characters" };
  }

  try {
    // Check ownership
    const shopRes = await pool.query(
      "SELECT owner_uid FROM shop WHERE shop_uid = $1",
      [shopUid]
    );

    if (shopRes.rowCount === 0 || shopRes.rows[0].owner_uid !== user.uid) {
      return { success: false, error: "Unauthorized" };
    }

    await pool.query(
      "UPDATE shop SET shop_bio = $1 WHERE shop_uid = $2",
      [bio.trim(), shopUid]
    );

    revalidatePath("/shop/dashboard");
    return { success: true };
  } catch (error) {
    console.error("Error updating bio:", error);
    return { success: false, error: "Internal server error" };
  }
}

export async function updateShopInfo(
  shopUid: string,
  data: {
    email: string;
    phone: string;
    location: string;
    instagram_url?: string | null;
    facebook_url?: string | null;
  }
) {
  const { user } = await authMe();
  if (!user) {
    return { success: false, error: "Unauthorized" };
  }
  // "instagram.com/myshop" becomes "https://instagram.com/myshop"
  const withHttps = (link: string | null | undefined) => {
    const value = typeof link === "string" ? link.trim() : "";
    if (!value) return null;
    return /^[a-z]+:\/\//i.test(value) ? value : `https://${value}`;
  };
  data = { ...data, instagram_url: withHttps(data.instagram_url), facebook_url: withHttps(data.facebook_url) };
  const inputError = checkShopInfo(data);
  if (inputError) return { success: false, error: inputError };

  try {
    // Check ownership
    const shopRes = await pool.query(
      "SELECT owner_uid FROM shop WHERE shop_uid = $1",
      [shopUid]
    );

    if (shopRes.rowCount === 0 || shopRes.rows[0].owner_uid !== user.uid) {
      return { success: false, error: "Unauthorized" };
    }

    await pool.query(
      "UPDATE shop SET shop_email = $1, shop_phone = $2, shop_location = $3, instagram_url = $4, facebook_url = $5 WHERE shop_uid = $6",
      [
        data.email.trim(),
        data.phone.trim(),
        data.location.trim(),
        data.instagram_url || null,
        data.facebook_url || null,
        shopUid,
      ]
    );

    revalidatePath("/shop/dashboard");
    return { success: true };
  } catch (error) {
    console.error("Error updating shop info:", error);
    return { success: false, error: "Internal server error" };
  }
}

// The shop's contact details. Social links must go to the shop's own page on
// that site, so a link can't send visitors somewhere unsafe.
function checkShopInfo(data: {
  email: unknown;
  phone: unknown;
  location: unknown;
  instagram_url?: unknown;
  facebook_url?: unknown;
}): string | null {
  if (typeof data.email !== "string" || typeof data.phone !== "string" || typeof data.location !== "string") {
    return "Email, phone and location are required";
  }
  if (!emailCheck.safeParse({ email: data.email.trim() }).success) return "Enter a valid email";
  if (!/^\+?[0-9 -]{6,20}$/.test(data.phone.trim())) return "Enter a valid phone number";
  const lengthError = tooLong({ Location: [data.location, 150] });
  if (lengthError) return lengthError;
  if (!isSocialLink(data.instagram_url, ["instagram.com"])) return "Use a link to your Instagram page, starting with https://";
  if (!isSocialLink(data.facebook_url, ["facebook.com", "fb.com"])) return "Use a link to your Facebook page, starting with https://";
  return null;
}
