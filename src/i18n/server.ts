import { cookies } from "next/headers";
import { en } from "./en";
import { bn } from "./bn";
import { LANG_COOKIE, toLang, type Lang } from "./types";

// The language this visitor picked, from the "lang" cookie. English by default.
export async function getLang(): Promise<Lang> {
  const store = await cookies();
  return toLang(store.get(LANG_COOKIE)?.value);
}

// The words for server pages, in the visitor's language
export async function getT() {
  return (await getLang()) === "bn" ? bn : en;
}
