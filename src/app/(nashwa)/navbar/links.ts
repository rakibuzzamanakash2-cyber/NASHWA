import type { Dict } from "@/i18n/en";

// The page links in the top menu; the words come from the language lists
export const NAV_LINKS: { href: string; label: keyof Dict["nav"] }[] = [
  { href: "/shops", label: "shops" },
  { href: "/university", label: "university" },
  { href: "/category", label: "category" },
  { href: "/feasts-events", label: "feastsEvents" },
];
