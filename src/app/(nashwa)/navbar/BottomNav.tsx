"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building, Calendar, Grid, Home, Store } from "@mynaui/icons-react";

const TABS = [
  { href: "/", label: "Home", Icon: Home },
  { href: "/shops", label: "Shops", Icon: Store },
  { href: "/category", label: "Category", Icon: Grid },
  { href: "/feasts-events", label: "Events", Icon: Calendar },
  { href: "/university", label: "University", Icon: Building },
];

// Page links for phones. Wider screens show them in the top bar instead.
export default function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="md:hidden shrink-0 flex bg-white border-t border-[#e2e2e2] pb-[env(safe-area-inset-bottom)]">
      {TABS.map(({ href, label, Icon }) => {
        const isActive = href === "/" ? pathname === "/" : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={isActive ? "page" : undefined}
            className={`flex-1 min-h-12 flex flex-col items-center justify-center gap-1 text-[10px] leading-none ${
              isActive ? "text-[#BA5B55] font-bold" : "text-[#787878]"
            }`}
          >
            <Icon size={20} stroke={1.5} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
