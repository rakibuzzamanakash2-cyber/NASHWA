import "./globals.css";
import { Metadata, Viewport } from "next";
import { siteUrl } from "@/lib/siteUrl";
import { authMe } from "@/app/(authentication)/lib/authMe";
import { redirect } from "next/navigation";
import { Toast } from "@/zustand/Toast";
import AuthStoreSetup from "@/zustand/authSetup";
import SocketProvider from "@/components/SocketProvider";
import { LanguageProvider } from "@/i18n/client";
import { getLang, getT } from "@/i18n/server";
import { defaultShareImage, ogLocale } from "@/lib/shareMeta";

export const viewport: Viewport = {
  themeColor: "#b3504a",
};

// Site-wide title, search text and link preview, in the visitor's language.
// Pages that have their own preview (products, shops, events) replace these.
export async function generateMetadata(): Promise<Metadata> {
  const [t, lang] = await Promise.all([getT(), getLang()]);
  const image = { url: defaultShareImage(lang), width: 1200, height: 630, alt: t.meta.shareTitle };
  return {
    // Lets share pictures and links use the full site address
    metadataBase: siteUrl("/"),
    title: t.meta.siteTitle,
    description: t.meta.siteDescription,
    keywords: ["Nashwa", "নাশওয়া", "student marketplace", "Bangladesh", "campus shopping", "student entrepreneurs", "শিক্ষার্থী উদ্যোক্তা"],
    openGraph: {
      title: t.meta.shareTitle,
      description: t.meta.shareDescription,
      siteName: "Nashwa",
      locale: ogLocale(lang),
      type: "website",
      images: [image],
    },
    twitter: { card: "summary_large_image", title: t.meta.shareTitle, description: t.meta.shareDescription, images: [image.url] },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const { user, activeShopUid, clearCookies } = await authMe();
  if (clearCookies) redirect("/api/clear-cookie");
  const lang = await getLang();

  return (
    <html lang={lang}>
      <body>
        <LanguageProvider lang={lang}>
          <AuthStoreSetup user={user} activeShopUid={activeShopUid} />
          <SocketProvider>{children}</SocketProvider>
          <Toast />
        </LanguageProvider>
      </body>
    </html>
  );
}
