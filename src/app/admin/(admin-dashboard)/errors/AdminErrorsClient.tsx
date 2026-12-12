"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { TabHeader } from "@/app/shop/dashboard/DashboardMenu";
import { EmptyState } from "@/components/PageShell";
import { btnPlain } from "@/lib/buttons";
import { useToastStore } from "@/zustand/toastStore";
import AdminTabs, { adminDate } from "../../component/AdminTabs";
import { useLang, useT } from "@/i18n/client";

export interface SiteErrorRow {
  fingerprint: string;
  source: string;
  message: string;
  stack: string | null;
  route: string | null;
  method: string | null;
  count: number;
  first_seen: string;
  last_seen: string;
  fixed: boolean;
}

export default function AdminErrorsClient({ errors, emailOn }: { errors: SiteErrorRow[]; emailOn: boolean }) {
  const t = useT();
  const [tab, setTab] = useState<"open" | "fixed">("open");
  const open = errors.filter((e) => !e.fixed);
  const fixed = errors.filter((e) => e.fixed);
  const shown = tab === "open" ? open : fixed;

  return (
    <>
      <TabHeader title={t.errors.title} text={emailOn ? t.errors.intro : `${t.errors.intro} ${t.errors.noEmail}`} />
      <AdminTabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: "open", label: t.errors.open, count: open.length },
          { id: "fixed", label: t.errors.fixed, count: fixed.length },
        ]}
      />
      {shown.length === 0 ? (
        <EmptyState title={tab === "open" ? t.errors.noneOpen : t.errors.noneFixed} text={tab === "open" ? t.errors.noneOpenText : undefined} />
      ) : (
        <ul className="flex flex-col gap-3">
          {shown.map((error) => <ErrorCard key={error.fingerprint} error={error} />)}
        </ul>
      )}
    </>
  );
}

function ErrorCard({ error }: { error: SiteErrorRow }) {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const addToast = useToastStore((s) => s.addToast);
  const [busy, setBusy] = useState(false);

  const mark = async (fixed: boolean) => {
    setBusy(true);
    try {
      const res = await fetch("/admin/api/errors", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
        body: JSON.stringify({ fingerprint: error.fingerprint, fixed }),
      });
      if (!res.ok) throw new Error();
      router.refresh();
    } catch {
      addToast(t.errors.failed, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className="card flex flex-col gap-2 p-4 text-sm md:px-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-bold wrap-break-word">{error.message}</p>
          <p className="mt-1 text-xs text-muted">
            <span className="rounded bg-page px-1.5 py-0.5 font-semibold text-[#1a1a1a]">{error.source === "browser" ? t.errors.browser : t.errors.server}</span>
            {" "}{error.method ? `${error.method} ` : ""}{error.route ?? "—"}
          </p>
          <p className="mt-1 text-xs text-muted">
            {t.errors.times(error.count)}, {t.errors.lastSeen(adminDate(error.last_seen, lang))}, {t.errors.firstSeen(adminDate(error.first_seen, lang))}
          </p>
        </div>
        <button type="button" disabled={busy} onClick={() => mark(!error.fixed)} className={btnPlain}>
          {error.fixed ? t.errors.reopen : t.errors.markFixed}
        </button>
      </div>
      {error.stack && (
        <details className="text-xs">
          <summary className="cursor-pointer text-brand">{t.errors.details}</summary>
          <pre className="mt-2 max-h-72 overflow-auto rounded bg-page p-3 whitespace-pre-wrap break-all">{error.stack}</pre>
        </details>
      )}
    </li>
  );
}
