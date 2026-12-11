import { cookies, headers } from "next/headers";
import { en } from "./en";
import { bn } from "./bn";
import { LANG_COOKIE, LANG_HEADER, toLang, type Lang } from "./types";

// The visitor's language: the one they picked (the "lang" cookie), otherwise
// the one their link asked for (?lang=bn, passed on by the proxy), otherwise
// English. Facebook and WhatsApp send no cookies, so ?lang=bn is what gives a
// shared link a Bangla preview.
export async function getLang(): Promise<Lang> {
  const saved = (await cookies()).get(LANG_COOKIE)?.value;
  if (saved === "en" || saved === "bn") return saved;
  return toLang((await headers()).get(LANG_HEADER));
}

// The words for server pages, in the visitor's language
export async function getT() {
  return (await getLang()) === "bn" ? bn : en;
}
