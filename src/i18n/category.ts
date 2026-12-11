import type { Dict } from "./en";

// Categories are saved in English; this shows them in the visitor's language
export function categoryName(t: Dict, name: string | null | undefined): string {
  if (!name) return "";
  return (t.categories as Record<string, string>)[name] ?? name;
}
