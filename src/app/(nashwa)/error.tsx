"use client";

import { useEffect } from "react";
import StatusPage from "@/components/StatusPage";
import { useT } from "@/i18n/client";
import { reportClientError } from "@/lib/reportClientError";

export default function ErrorPage({ error }: { error: Error & { digest?: string } }) {
  const t = useT();
  useEffect(() => {
    console.error(error);
    reportClientError(error);
  }, [error]);

  return (
    <StatusPage title={t.status.wrong} text={t.status.wrongText}>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="px-5 py-2.5 border border-brand text-brand text-xs font-bold cursor-pointer rounded-lg"
      >
        {t.status.tryAgain}
      </button>
    </StatusPage>
  );
}
