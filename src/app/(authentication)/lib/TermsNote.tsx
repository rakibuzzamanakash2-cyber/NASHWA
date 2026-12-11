"use client";

import Link from "next/link";
import { useT } from "@/i18n/client";

// "By continuing, you agree to …" with links, in the right word order for
// each language
export default function TermsNote() {
  const t = useT();
  return (
    <p className="text-xs text-muted text-center">
      {t.auth.termsBefore}{" "}
      <Link href="/terms-conditions" className="text-brand hover:underline">{t.auth.terms}</Link>{" "}
      {t.auth.and}{" "}
      <Link href="/privacy-policy" className="text-brand hover:underline">{t.auth.privacy}</Link>
      {t.auth.termsAfter ? ` ${t.auth.termsAfter}` : ""}
    </p>
  );
}
