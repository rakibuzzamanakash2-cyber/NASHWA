import Link from "next/link";
import { getT } from "@/i18n/server";
import LanguageSwitch from "@/i18n/LanguageSwitch";

// The frame around the sign-in and sign-up pages
export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const t = await getT();
  return (
    <div className="min-h-dvh flex flex-col lg:flex-row">
      <div className="gamcha h-16 lg:h-auto lg:w-64 xl:w-80 shrink-0" aria-hidden="true" />
      <div className="flex-1 flex flex-col px-3 pb-6">
        <div className="flex-1 lg:flex lg:items-center">{children}</div>
        <p className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-center text-sm">
          <Link href="/" className="text-muted hover:text-brand hover:underline">{t.auth.lookAround}</Link>
          <LanguageSwitch className="text-muted" />
        </p>
      </div>
    </div>
  );
}
