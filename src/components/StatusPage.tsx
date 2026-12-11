"use client";

import Link from "next/link";
import { useT } from "@/i18n/client";

interface StatusPageProps {
  title: string;
  text: string;
  children?: React.ReactNode;
}

export default function StatusPage({ title, text, children }: StatusPageProps) {
  const t = useT();
  return (
    <div className="flex-1 w-full min-h-[60vh] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border border-line rounded-2xl p-8 text-center flex flex-col items-center gap-3">
        <h1 className="text-xl font-bold text-[#1a1a1a]">{title}</h1>
        <p className="text-sm text-muted">{text}</p>
        <div className="flex flex-wrap justify-center gap-3 mt-2">
          {children}
          <Link
            href="/"
            className="px-5 py-2.5 bg-brand border border-brand text-white text-xs font-bold hover:bg-white hover:text-brand transition-colors rounded-lg"
          >
            {t.status.goHome}
          </Link>
        </div>
      </div>
    </div>
  );
}
