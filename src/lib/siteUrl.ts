// Full address of a page on this site. Behind a host's proxy the request's own
// address is an internal one, so it can't be used. Set NEXT_PUBLIC_BASE_URL to
// the site's address (your own domain, or the .vercel.app one). Without it,
// Vercel's own production address is used.
export function siteUrl(path: string): URL {
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return new URL(
    path,
    process.env.NEXT_PUBLIC_BASE_URL || (vercel ? `https://${vercel}` : "http://localhost:3000"),
  );
}
