import type { Metadata } from "next";

const DEFAULT_IMAGE = "/og.png";

// A Cloudinary photo cut to the shape Facebook and WhatsApp show (1200 × 630).
// Pages without a photo use Nashwa's own share picture.
export function shareImage(photo?: string | null): string {
  if (photo && photo.startsWith("https://res.cloudinary.com/") && photo.includes("/upload/")) {
    return photo.replace("/upload/", "/upload/c_fill,g_auto,w_1200,h_630,f_jpg,q_auto/");
  }
  return DEFAULT_IMAGE;
}

// The title, text and picture shown when a Nashwa link is shared
export function shareMeta({
  title,
  description,
  photo,
  path,
}: {
  title: string;
  description: string;
  photo?: string | null;
  path: string;
}): Metadata {
  const text = description.replace(/\s+/g, " ").trim().slice(0, 160);
  const image = { url: shareImage(photo), width: 1200, height: 630, alt: title };
  return {
    title: `${title} - Nashwa`,
    description: text,
    alternates: { canonical: path },
    openGraph: { title, description: text, url: path, siteName: "Nashwa", type: "website", images: [image] },
    twitter: { card: "summary_large_image", title, description: text, images: [image.url] },
  };
}
