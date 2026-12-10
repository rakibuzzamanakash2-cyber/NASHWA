"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/admin/dashboard", label: "Dashboard" },
  { href: "/admin/shops", label: "Shops" },
  { href: "/admin/universities", label: "Universities" },
  { href: "/admin/events", label: "Events" },
  { href: "/admin/reports", label: "Reports" },
  { href: "/admin/payments", label: "Fee payments" },
];

export default function AdminNav() {
  const pathname = usePathname();

  return (
    <nav className="flex-1 px-2 pb-2 md:p-4 flex md:flex-col gap-1 whitespace-nowrap overflow-x-auto custom-scrollbar md:overflow-y-auto">
      {LINKS.map(({ href, label }) => {
        const isActive = pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={isActive ? "page" : undefined}
            className={`px-3 py-2 md:px-4 md:py-2.5 text-sm rounded-lg transition-colors ${
              isActive ? "bg-brand text-white font-semibold" : "text-[#b5b5b5] hover:text-white hover:bg-white/5"
            }`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
