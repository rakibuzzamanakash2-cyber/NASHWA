// Small checks used by many API routes, so every route treats input the same way

// A photo link is only accepted when it points at our Cloudinary account.
// Anything else (another site, a script link, a tracking pixel) is refused.
export function isOurPhotoUrl(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 500) return false;
  const cloud = process.env.CLOUDINARY_CLOUD_NAME || process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const start = cloud ? `https://res.cloudinary.com/${cloud}/` : "https://res.cloudinary.com/";
  return value.startsWith(start) && !/[\s"'<>\\]/.test(value);
}

// Text from the browser: trimmed, or "" when it isn't text at all
export function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

// Returns a message when a field is longer than allowed, otherwise null
export function tooLong(fields: Record<string, [value: unknown, max: number]>): string | null {
  for (const [label, [value, max]] of Object.entries(fields)) {
    if (typeof value === "string" && value.trim().length > max) {
      return `${label} can be at most ${max} characters`;
    }
  }
  return null;
}

// A link to the shop's own page on one of the allowed sites, or empty
export function isSocialLink(value: unknown, sites: string[]): boolean {
  if (value == null || value === "") return true;
  if (typeof value !== "string" || value.length > 300) return false;
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^(www\.|m\.)/, "");
    return url.protocol === "https:" && sites.includes(host);
  } catch {
    return false;
  }
}

// Lists like product choices or details: at most `maxRows` rows, short text only
export function isShortList(value: unknown, maxRows: number, maxText: number): boolean {
  if (!Array.isArray(value) || value.length > maxRows) return false;
  const short = (item: unknown): boolean =>
    typeof item === "string" ? item.length <= maxText
      : Array.isArray(item) ? item.length <= 50 && item.every(short)
      : typeof item === "number" || typeof item === "boolean" || item == null;
  return value.every((row) => row && typeof row === "object" && Object.values(row).every(short));
}
