import "./globals.css";
import { Metadata, Viewport } from "next";
import { siteUrl } from "@/lib/siteUrl";
import { authMe } from "@/app/(authentication)/lib/authMe";
import { redirect } from "next/navigation";
import { Toast } from "@/zustand/Toast";
import AuthStoreSetup from "@/zustand/authSetup";
import SocketProvider from "@/components/SocketProvider";
import { LanguageProvider } from "@/i18n/client";
import { getLang } from "@/i18n/server";

export const viewport: Viewport = {
  themeColor: "#b3504a",
};

export const metadata: Metadata = {
  // Lets share pictures and links use the full site address
  metadataBase: siteUrl("/"),
  title: "Nashwa — Student Entrepreneur Marketplace",
  description:
    "Nashwa is a social e-commerce platform for student entrepreneurs of Bangladesh. Discover unique handcrafted products, follow your favourite shops, and support campus businesses.",
  keywords: [
    "Nashwa",
    "student marketplace",
    "Bangladesh",
    "campus shopping",
    "student entrepreneurs",
  ],
  openGraph: {
    title: "Nashwa — buy from students on your campus",
    description: "Food, crafts, clothes and services from student shops. Pay cash when it arrives.",
    siteName: "Nashwa",
    locale: "en_BD",
    type: "website",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Nashwa — buy from students on your campus" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Nashwa — buy from students on your campus",
    description: "Food, crafts, clothes and services from student shops. Pay cash when it arrives.",
    images: ["/og.png"],
  },
};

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
