"use client";

import Link from "next/link";
import LogoMark from "@/components/LogoMark";
import { useT } from "@/i18n/client";
import LanguageSwitch from "@/i18n/LanguageSwitch";

// The end of the browsing pages: what Nashwa is, where to go next, and the
// language switch
export default function SiteFooter() {
  const t = useT();
  const groups: { title: string; links: { label: string; href: string }[] }[] = [
    {
      title: t.footer.browse,
      links: [
        { label: t.footer.shops, href: "/shops" },
        { label: t.footer.categories, href: "/category" },
        { label: t.footer.universities, href: "/university" },
        { label: t.footer.feastsEvents, href: "/feasts-events" },
      ],
    },
    {
      title: t.footer.sell,
      links: [
        { label: t.footer.openShop, href: "/shop/create-shop" },
        { label: t.footer.hostEvent, href: "/feasts-events" },
      ],
    },
    {
      title: t.footer.nashwa,
      links: [
        { label: t.footer.terms, href: "/terms-conditions" },
        { label: t.footer.privacy, href: "/privacy-policy" },
      ],
    },
  ];

  return (
    <footer className="mt-6 border-t border-line pt-6 pb-16 md:pb-6 text-sm">
      <div className="flex flex-col gap-6 md:flex-row md:justify-between">
        <div className="flex max-w-xs items-start gap-3">
          <LogoMark size={32} />
          <p className="text-muted">
            <span className="block font-bold text-[#1a1a1a]">{t.footer.nashwa}</span>
            {t.footer.about}
          </p>
        </div>
        <nav aria-label={t.a11y.footer} className="grid grid-cols-2 gap-x-8 gap-y-5 sm:grid-cols-3">
          {groups.map((group) => (
            <div key={group.title}>
              <h2 className="mb-2 font-semibold">{group.title}</h2>
              <ul className="flex flex-col gap-1.5">
                {group.links.map((link) => (
                  <li key={link.label}>
                    <Link href={link.href} className="text-muted hover:text-brand hover:underline">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-xs text-muted">
        <p>{t.footer.copyright(new Date().getFullYear())}</p>
        <p className="flex items-center gap-2">
          {t.footer.language}:
          <LanguageSwitch className="rounded-lg border border-line px-3 py-1.5 text-sm text-[#1a1a1a] hover:border-brand" />
        </p>
      </div>
    </footer>
  );
}
