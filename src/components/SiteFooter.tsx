import Link from "next/link";
import LogoMark from "@/components/LogoMark";

const GROUPS: { title: string; links: { label: string; href: string }[] }[] = [
  {
    title: "Browse",
    links: [
      { label: "Shops", href: "/shops" },
      { label: "Categories", href: "/category" },
      { label: "Universities", href: "/university" },
      { label: "Feasts & events", href: "/feasts-events" },
    ],
  },
  {
    title: "Sell on Nashwa",
    links: [
      { label: "Open a shop", href: "/shop/create-shop" },
      { label: "Host an event", href: "/feasts-events" },
    ],
  },
  {
    title: "Nashwa",
    links: [
      { label: "Terms & conditions", href: "/terms-conditions" },
      { label: "Privacy policy", href: "/privacy-policy" },
    ],
  },
];

// The end of the browsing pages: what Nashwa is, and where to go next
export default function SiteFooter() {
  return (
    <footer className="mt-6 border-t border-line pt-6 pb-16 md:pb-6 text-sm">
      <div className="flex flex-col gap-6 md:flex-row md:justify-between">
        <div className="flex max-w-xs items-start gap-3">
          <LogoMark size={32} />
          <p className="text-muted">
            <span className="block font-bold text-[#1a1a1a]">Nashwa</span>
            Student shops from campuses across Bangladesh. Order in a few taps and pay cash when it arrives.
          </p>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-8 gap-y-5 sm:grid-cols-3">
          {GROUPS.map((group) => (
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
      <p className="mt-6 text-xs text-muted">© {new Date().getFullYear()} Nashwa. Made by students, for students.</p>
    </footer>
  );
}
