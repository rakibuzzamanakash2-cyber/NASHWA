"use server";

import { cookies } from "next/headers";
import { LANG_COOKIE, LANG_COOKIE_AGE, toLang } from "./types";

// Remembers the chosen language for a year
export async function setLanguage(value: string) {
  const store = await cookies();
  store.set(LANG_COOKIE, toLang(value), {
    path: "/",
    maxAge: LANG_COOKIE_AGE,
    sameSite: "lax",
  });
}
