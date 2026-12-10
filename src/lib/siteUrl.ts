// Full address of a page on this site. Behind a host's proxy the request's own
// address is an internal one (like localhost:3000), so it can't be used.
// Render fills in RENDER_EXTERNAL_URL by itself. Set NEXT_PUBLIC_BASE_URL on
// your own computer, or when the site gets its own domain.
export function siteUrl(path: string): URL {
  return new URL(
    path,
    process.env.NEXT_PUBLIC_BASE_URL || process.env.RENDER_EXTERNAL_URL || "http://localhost:3000",
  );
}
