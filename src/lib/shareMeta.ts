import type { Metadata } from "next";

import type { Lang } from "@/i18n/types";

// Nashwa's own share picture, with its words in the preview's language
export const defaultShareImage = (lang: Lang) => (lang === "bn" ? "/og-bn.png" : "/og.png");

// A Cloudinary photo cut to the shape Facebook and WhatsApp show (1200 × 630).
// Pages without a photo use Nashwa's own share picture.
export function shareImage(photo: string | null | undefined, lang: Lang): string {
  if (photo && photo.startsWith("https://res.cloudinary.com/") && photo.includes("/upload/")) {
    return photo.replace("/upload/", "/upload/c_fill,g_auto,w_1200,h_630,f_jpg,q_auto/");
  }
  return defaultShareImage(lang);
}

// The page address in each language. The Bangla one carries ?lang=bn, which is
// how Facebook and WhatsApp (they send no cookies) get the Bangla preview.
export function languageLinks(path: string, lang: Lang) {
  const bnPath = `${path}${path.includes("?") ? "&" : "?"}lang=bn`;
  return {
    canonical: lang === "bn" ? bnPath : path,
    languages: { en: path, bn: bnPath },
  };
}

// For Facebook: the language the preview is written in
export const ogLocale = (lang: Lang) => (lang === "bn" ? "bn_BD" : "en_BD");

// The title, text and picture shown when a Nashwa link is shared
export function shareMeta({
  title,
  description,
  photo,
  path,
  lang,
}: {
  title: string;
  description: string;
  photo?: string | null;
  path: string;
  lang: Lang;
}): Metadata {
  const text = description.replace(/\s+/g, " ").trim().slice(0, 160);
  const image = { url: shareImage(photo, lang), width: 1200, height: 630, alt: title };
  const links = languageLinks(path, lang);
  return {
    title: `${title} - Nashwa`,
    description: text,
    alternates: links,
    openGraph: {
      title,
      description: text,
      url: links.canonical,
      siteName: "Nashwa",
      locale: ogLocale(lang),
      type: "website",
      images: [image],
    },
    twitter: { card: "summary_large_image", title, description: text, images: [image.url] },
  };
}
