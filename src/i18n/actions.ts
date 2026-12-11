"use server";

import { cookies } from "next/headers";
import { LANG_COOKIE, toLang } from "./types";

// Remembers the chosen language for a year
export async function setLanguage(value: string) {
  const store = await cookies();
  store.set(LANG_COOKIE, toLang(value), {
    path: "/",
    maxAge: 365 * 24 * 60 * 60,
    sameSite: "lax",
  });
}
