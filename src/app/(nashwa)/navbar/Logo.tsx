"use client";

import Link from "next/link";
import { useAuthStore } from "@/zustand/authStore";
import { useRouter } from "next/navigation";
import LogoMark from "@/components/LogoMark";

const Logo = () => {
  const { activeShop } = useAuthStore();
  const router = useRouter();

  const handleClick = (e: React.MouseEvent) => {
    if (activeShop) {
      e.preventDefault();
      router.push("/shop/dashboard");
    }
  };

  return (
    <Link href="/" onClick={handleClick} aria-label="Nashwa home" className="w-fit flex items-center gap-2 sm:gap-2.5">
      <LogoMark size={38} className="h-8 w-8 sm:h-[38px] sm:w-[38px]" />
      <div className="leading-none flex flex-col justify-center items-start gap-1">
        <p className="font-bold text-2xl leading-none text-brand">Nashwa</p>
        <p className="text-2xs leading-none whitespace-nowrap text-muted max-[380px]:hidden">The path to growth</p>
      </div>
    </Link>
  );
};

export default Logo;