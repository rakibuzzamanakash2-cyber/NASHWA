import Logo from "./Logo";
import SearchBar from "./SearchBar";
import NavButton from "./NavButton";
import NavLink from "./NavLink";
import type { User } from "@/zustand/authStore";

interface NavbarProps {
  user: User | null;
}

// Wide screens: everything in one row. Smaller screens: the search bar moves
// to its own row. On phones the page links are in the bar at the bottom.
export default function Navbar({ user }: NavbarProps) {
  return (
    <nav className="relative z-30 w-full shrink-0 flex flex-wrap xl:flex-nowrap justify-between items-center gap-x-3 md:gap-x-6 gap-y-2 px-3 py-2 md:px-5 md:py-3 bg-white">
      <Logo />
      <NavLink />
      <div className="order-last w-full xl:order-none xl:w-90">
        <SearchBar />
      </div>
      <NavButton serverUser={user} />
    </nav>
  );
}
