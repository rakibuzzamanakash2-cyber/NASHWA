"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building, Calendar, Home, Store, UsersGroup } from "@mynaui/icons-react";
import { useT } from "@/i18n/client";

// Page links for phones. Wider screens show them in the top bar instead.
// "Campus" opens the visitor's own campus once they've picked one.
export default function BottomNav({ campusUid }: { campusUid: string | null }) {
  const pathname = usePathname();
  const t = useT();

  const TABS = [
    { href: "/", match: "/", label: t.nav.home, Icon: Home },
    { href: "/shops", match: "/shops", label: t.nav.shops, Icon: Store },
    { href: campusUid ? `/university/${campusUid}` : "/university", match: "/university", label: t.nav.myCampus, Icon: Building },
    { href: "/community", match: "/community", label: t.nav.community, Icon: UsersGroup },
    { href: "/feasts-events", match: "/feasts-events", label: t.nav.events, Icon: Calendar },
  ];

  return (
    <nav className="md:hidden shrink-0 flex bg-white border-t border-line pb-[env(safe-area-inset-bottom)]">
      {TABS.map(({ href, match, label, Icon }) => {
        const isActive = match === "/" ? pathname === "/" : pathname.startsWith(match);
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
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
