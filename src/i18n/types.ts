export type Lang = "en" | "bn";
export const LANGS: Lang[] = ["en", "bn"];
export const LANG_COOKIE = "lang";
export const LANG_COOKIE_AGE = 365 * 24 * 60 * 60; // one year
// A link can carry ?lang=bn, so a shared link opens (and previews) in Bangla.
// The proxy passes it on to the page in this header.
export const LANG_PARAM = "lang";
export const LANG_HEADER = "x-nashwa-lang";

export function toLang(value: string | undefined | null): Lang {
  return value === "bn" ? "bn" : "en";
}

// For dates: Bangla month and day names, but the same digits as prices
export function dateLocale(lang: Lang): string {
  return lang === "bn" ? "bn-BD-u-nu-latn" : "en-GB";
}
