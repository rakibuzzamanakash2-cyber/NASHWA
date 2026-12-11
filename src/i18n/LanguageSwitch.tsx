"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { setLanguage } from "./actions";
import { useLang } from "./client";

// Shows the other language in its own script: "বাংলা" on the English site,
// "English" on the Bangla site
export default function LanguageSwitch({ className = "" }: { className?: string }) {
  const lang = useLang();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const next = lang === "bn" ? "en" : "bn";

  return (
    <button
      type="button"
      lang={next}
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          await setLanguage(next);
          router.refresh();
        })
      }
      aria-label={next === "bn" ? "বাংলায় দেখুন (Show in Bangla)" : "Show in English (ইংরেজিতে দেখুন)"}
      className={`cursor-pointer font-semibold hover:text-brand disabled:opacity-50 ${className}`}
    >
      {next === "bn" ? "বাংলা" : "English"}
    </button>
  );
}
