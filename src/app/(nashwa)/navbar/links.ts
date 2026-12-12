import type { Dict } from "@/i18n/en";

// The page links in the top menu; the words come from the language lists.
// "wide" links only show on wide screens, where there's room.
export const NAV_LINKS: { href: string; label: keyof Dict["nav"]; wide?: boolean }[] = [
  { href: "/shops", label: "shops" },
  { href: "/university", label: "university" },
  { href: "/community", label: "community" },
  { href: "/feasts-events", label: "feastsEvents" },
  { href: "/category", label: "category", wide: true },
];
