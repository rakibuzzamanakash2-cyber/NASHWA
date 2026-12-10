import Link from "next/link";
import { NAV_LINKS } from "./links";

export default function NavLink() {
  return (
    <div className="hidden md:flex justify-center items-center gap-6 2xl:gap-10 leading-none text-xs mt-1 text-[#1a1a1a] whitespace-nowrap">
      {NAV_LINKS.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className="cursor-pointer hover:text-[#BA5B55] transition-colors duration-300"
        >
          {link.label}
        </Link>
      ))}
    </div>
  );
}
