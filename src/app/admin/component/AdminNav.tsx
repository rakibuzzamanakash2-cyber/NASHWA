"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building, CalendarArrowDown, ChartColumn, Dollar, Flag, Home, Package, Percentage, Store, UserCheck, UsersGroup, Danger } from "@mynaui/icons-react";
import type { Dict } from "@/i18n/en";
import type { WaitingCounts } from "../lib/waitingCounts";
import { useT } from "@/i18n/client";

const LINKS: { href: string; label: keyof Dict["adminMenu"]; Icon: typeof Home; count?: keyof WaitingCounts }[] = [
  { href: "/admin/dashboard", label: "dashboard", Icon: Home },
  { href: "/admin/sales", label: "sales", Icon: ChartColumn },
  { href: "/admin/shops", label: "shops", Icon: Store, count: "shops" },
  { href: "/admin/products", label: "products", Icon: Package },
  { href: "/admin/universities", label: "universities", Icon: Building, count: "universities" },
  { href: "/admin/students", label: "students", Icon: UserCheck, count: "students" },
  { href: "/admin/events", label: "events", Icon: CalendarArrowDown, count: "events" },
  { href: "/admin/reports", label: "reports", Icon: Flag, count: "reports" },
  { href: "/admin/community", label: "community", Icon: UsersGroup, count: "community" },
  { href: "/admin/commission", label: "commission", Icon: Percentage },
  { href: "/admin/payments", label: "payments", Icon: Dollar, count: "payments" },
  { href: "/admin/errors", label: "errors", Icon: Danger, count: "errors" },
];

export default function AdminNav({ counts }: { counts: WaitingCounts }) {
  const t = useT();
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);

  // On phones the menu scrolls sideways, so bring the open page into view
  useEffect(() => {
    navRef.current?.querySelector("[aria-current]")?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [pathname]);

  return (
    <nav ref={navRef} aria-label={t.admin.adminMenu} className="flex shrink-0 gap-1 overflow-x-auto custom-scrollbar border-b border-line bg-white px-2 py-2 md:w-52 md:flex-col md:overflow-y-auto md:border-r md:border-b-0 md:p-3 lg:w-60">
      {LINKS.map(({ href, label, Icon, count }) => {
        const isActive = pathname.startsWith(href);
        const waiting = count ? counts[count] : 0;
        return (
          <Link
            key={href}
            href={href}
            aria-current={isActive ? "page" : undefined}
            className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2.5 text-sm whitespace-nowrap transition-colors md:gap-3 ${
              isActive ? "bg-brand/10 font-semibold text-brand" : "hover:bg-page"
            }`}
          >
            <Icon size={20} stroke={1.5} className="hidden md:block" />
            <span className="md:flex-1">{t.adminMenu[label]}</span>
            {waiting > 0 && <span className="min-w-5 rounded-full bg-brand px-1.5 py-1 text-center text-xs font-bold leading-none text-white">{waiting}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
