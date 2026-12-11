"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building, Calendar, Grid, Home, Store } from "@mynaui/icons-react";
import { useT } from "@/i18n/client";

const TABS = [
  { href: "/", label: "home", Icon: Home },
  { href: "/shops", label: "shops", Icon: Store },
  { href: "/category", label: "category", Icon: Grid },
  { href: "/feasts-events", label: "events", Icon: Calendar },
  { href: "/university", label: "university", Icon: Building },
];

// Page links for phones. Wider screens show them in the top bar instead.
export default function BottomNav() {
  const pathname = usePathname();
  const t = useT();

  return (
    <nav className="md:hidden shrink-0 flex bg-white border-t border-line pb-[env(safe-area-inset-bottom)]">
      {TABS.map(({ href, label, Icon }) => {
        const isActive = href === "/" ? pathname === "/" : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={isActive ? "page" : undefined}
            className={`flex-1 min-h-12 flex flex-col items-center justify-center gap-1 text-2xs leading-none ${
              isActive ? "text-brand font-bold" : "text-muted"
            }`}
          >
            <Icon size={20} stroke={1.5} />
            {t.nav[label as "home"]}
          </Link>
        );
      })}
    </nav>
  );
}
