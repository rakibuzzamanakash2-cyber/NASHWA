"use client";

import Link from "next/link";
import { useAuthStore } from "@/zustand/authStore";
import { useRouter } from "next/navigation";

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
    <Link href="/" onClick={handleClick} className="w-fit">
      <div className=" leading-none flex flex-col justify-center items-start gap-1">
        <p className="font-bold text-2xl leading-none text-brand">Nashwa</p>
        <p className="text-2xs leading-none whitespace-nowrap text-muted">The path to growth</p>
      </div>
    </Link>
  );
};

export default Logo;