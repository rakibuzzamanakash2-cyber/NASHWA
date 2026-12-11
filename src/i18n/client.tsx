"use client";

import { createContext, useContext } from "react";
import { en } from "./en";
import { bn } from "./bn";
import type { Lang } from "./types";

const LanguageContext = createContext<Lang>("en");

// Given the language once at the top of the page, so every part can read it
export function LanguageProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return <LanguageContext.Provider value={lang}>{children}</LanguageContext.Provider>;
}

export function useLang(): Lang {
  return useContext(LanguageContext);
}

// The words for browser components, in the visitor's language
export function useT() {
  return useLang() === "bn" ? bn : en;
}
