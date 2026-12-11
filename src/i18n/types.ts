export type Lang = "en" | "bn";
export const LANGS: Lang[] = ["en", "bn"];
export const LANG_COOKIE = "lang";

export function toLang(value: string | undefined | null): Lang {
  return value === "bn" ? "bn" : "en";
}

// For dates: Bangla month and day names, but the same digits as prices
export function dateLocale(lang: Lang): string {
  return lang === "bn" ? "bn-BD-u-nu-latn" : "en-GB";
}
