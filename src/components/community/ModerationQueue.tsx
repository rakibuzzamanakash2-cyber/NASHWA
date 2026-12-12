"use client";

import { useState } from "react";
import Link from "next/link";
import { EmptyState } from "@/components/PageShell";
import { btnDanger, btnPlain } from "@/lib/buttons";
import { FIELD } from "@/components/Field";
import { useToastStore } from "@/zustand/toastStore";
import { useT } from "@/i18n/client";
import type { QueueItem } from "@/lib/communityModeration";
import { timeAgo } from "./kinds";

// Hidden and reported posts and comments, each with Keep or Remove.
// endpoint: the moderators' API on the site, or the admins' one.
export default function ModerationQueue({ items, endpoint }: { items: QueueItem[]; endpoint: string }) {
  const t = useT();
  const [left, setLeft] = useState(items);

  if (left.length === 0) return <EmptyState title={t.community.modEmpty} text={t.community.modEmptyText} />;

  return (
    <ul className="flex flex-col gap-3">
      {left.map((item) => (
        <QueueCard
          key={item.comment_uid ?? item.post_uid}
          item={item}
          endpoint={endpoint}
          onDone={() => setLeft((prev) => prev.filter((x) => x !== item))}
        />
      ))}
    </ul>
  );
}

const reasonText = (t: ReturnType<typeof useT>, raw: string) => {
  const [code, ...rest] = raw.split(": ");
  const label = (t.community.reasons as Record<string, string>)[code] ?? code;
  return rest.length ? `${label}: ${rest.join(": ")}` : label;
};

function QueueCard({ item, endpoint, onDone }: { item: QueueItem; endpoint: string; onDone: () => void }) {
  const t = useT();
  const addToast = useToastStore((s) => s.addToast);
  const [removing, setRemoving] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  const decide = async (action: "restore" | "remove") => {
    setBusy(true);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
        body: JSON.stringify({ postUid: item.post_uid, commentUid: item.comment_uid, action, reason: action === "remove" ? reason : undefined }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || data.message || t.community.failed);
      addToast(t.community.done, "success");
      onDone();
    } catch (error) {
      addToast((error instanceof Error && error.message) || t.community.failed, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className="card flex flex-col gap-3 p-4 text-sm">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded bg-page px-1.5 py-0.5 font-semibold">{item.comment_uid ? t.community.isComment : t.community.isPost}</span>
        {item.status === "hidden" && <span className="rounded bg-amber-50 px-1.5 py-0.5 font-semibold text-amber-800">{t.community.hiddenBadge}</span>}
        {item.open_reports > 0 && <span className="font-semibold">{t.community.reportsCount(item.open_reports)}</span>}
        <span className="text-muted">
          {item.author_name}, {timeAgo(item.created_at, t)}{item.campus_name ? `, ${item.campus_name}` : `, ${t.community.allNashwa}`}
        </span>
        <Link href={`/community/${item.post_uid}`} target="_blank" className="ml-auto text-brand hover:underline">{t.community.open}</Link>
      </div>
      <p className="whitespace-pre-line wrap-break-word">{item.body.length > 600 ? `${item.body.slice(0, 600)}…` : item.body}</p>
      {item.reasons.length > 0 && (
        <ul className="flex flex-col gap-1 border-t border-line pt-2 text-xs text-muted">
          {item.reasons.slice(0, 5).map((r, i) => <li key={i}>“{reasonText(t, r)}”</li>)}
        </ul>
      )}
      {removing ? (
        <div className="flex flex-col gap-2 border-t border-line pt-3">
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold">{t.community.removeReason}</span>
            <input autoFocus maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} className={FIELD} />
          </label>
          <div className="flex gap-2">
            <button type="button" disabled={busy} onClick={() => decide("remove")} className={btnDanger}>{t.community.remove}</button>
            <button type="button" onClick={() => setRemoving(false)} className={btnPlain}>{t.dash.cancel}</button>
          </div>
        </div>
      ) : (
        <div className="flex gap-2 border-t border-line pt-3">
          <button type="button" disabled={busy} onClick={() => decide("restore")} className={btnPlain}>{t.community.keep}</button>
          <button type="button" disabled={busy} onClick={() => setRemoving(true)} className={btnDanger}>{t.community.remove}</button>
        </div>
      )}
    </li>
  );
}
