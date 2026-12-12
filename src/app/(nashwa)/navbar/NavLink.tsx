"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_LINKS } from "./links";
import { useT } from "@/i18n/client";

export default function NavLink() {
  const pathname = usePathname();
  const t = useT();

  return (
    <div className="hidden md:flex items-center gap-1 2xl:gap-3 text-sm whitespace-nowrap">
      {NAV_LINKS.map((link) => {
        const isActive = pathname.startsWith(link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={isActive ? "page" : undefined}
            className={`px-3 py-1.5 rounded-lg transition-colors ${link.wide ? "hidden min-[1440px]:block" : ""} ${
              isActive ? "bg-brand/10 text-brand font-semibold" : "hover:text-brand"
            }`}
          >
            {t.nav[link.label] as string}
          </Link>
        );
      })}
    </div>
  );
}
