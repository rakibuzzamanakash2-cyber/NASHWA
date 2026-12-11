"use client";

import { createContext, useCallback, useContext } from "react";
import { en } from "./en";
import { bn } from "./bn";
import { serverText, translateApiFields } from "./server-text";
import type { Lang } from "./types";

const LanguageContext = createContext<Lang>("en");

// The language the page is in right now, read by the fetch wrapper below
let pageLang: Lang = "en";
let fetchWrapped = false;

// The API speaks English. When the page is in Bangla, the error, message and
// reply texts in our own API answers are translated before any component
// reads them, so every toast and form error shows Bangla without each
// component having to do it.
function translateApiAnswers(lang: Lang) {
  pageLang = lang;
  if (fetchWrapped || typeof window === "undefined") return;
  fetchWrapped = true;
  const original = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const res = await original(input, init);
    if (pageLang !== "bn") return res;
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (new URL(url, window.location.href).origin !== window.location.origin) return res;
    if (!(res.headers.get("content-type") ?? "").includes("application/json")) return res;
    const data = await res.clone().json().catch(() => undefined);
    if (!translateApiFields("bn", data)) return res;
    const headers = new Headers(res.headers);
    headers.delete("content-length");
    headers.delete("content-encoding");
    return new Response(JSON.stringify(data), { status: res.status, statusText: res.statusText, headers });
  };
}

// Given the language once at the top of the page, so every part can read it
export function LanguageProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  // Set during render (not in an effect) so it is in place before any child
  // component's first request.
  translateApiAnswers(lang);
  return <LanguageContext.Provider value={lang}>{children}</LanguageContext.Provider>;
}

export function useLang(): Lang {
  return useContext(LanguageContext);
}

// The words for browser components, in the visitor's language
export function useT() {
  return useLang() === "bn" ? bn : en;
}

// The full link to a page, for copying and sharing. In Bangla it carries
// ?lang=bn, so the preview and the page open in Bangla for whoever gets it.
export function shareLink(path: string, lang: Lang) {
  const url = new URL(path, window.location.origin);
  if (lang === "bn") url.searchParams.set("lang", "bn");
  return url.toString();
}

// Translates a text that came from the server (a saved notification, a
// message returned by a server action)
export function useServerText() {
  const lang = useLang();
  return useCallback((text: string) => serverText(lang, text), [lang]);
}
