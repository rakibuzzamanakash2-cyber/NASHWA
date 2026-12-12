"use client";

import { useState } from "react";
import { DotsVertical } from "@mynaui/icons-react";
import Modal from "@/components/Modal";
import { FIELD } from "@/components/Field";
import { btnDanger, btnPlain } from "@/lib/buttons";
import { useToastStore } from "@/zustand/toastStore";
import { useT } from "@/i18n/client";
import ReportModal from "./ReportModal";

type ModAction = "pin" | "unpin" | "hide" | "remove";

// The "more" menu on a post or comment: Report for everyone else, and
// pin / hide / remove for this campus's moderators
export default function PostMenu({
  postUid,
  commentUid,
  canReport,
  canModerate,
  pinned = false,
  onChanged,
}: {
  postUid: string;
  commentUid?: string;
  canReport: boolean;
  canModerate: boolean;
  pinned?: boolean;
  /** After a moderator action: "gone" when it left the board */
  onChanged: (result: "gone" | "pinned" | "unpinned") => void;
}) {
  const t = useT();
  const addToast = useToastStore((s) => s.addToast);
  const [open, setOpen] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  if (!canReport && !canModerate) return null;

  const act = async (action: ModAction) => {
    setBusy(true);
    try {
      const res = await fetch("/api/community/moderate", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
        body: JSON.stringify({ postUid, commentUid, action, reason: action === "remove" ? reason : undefined }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || t.community.failed);
      addToast(t.community.done, "success");
      setRemoving(false);
      onChanged(action === "pin" ? "pinned" : action === "unpin" ? "unpinned" : "gone");
    } catch (error) {
      addToast((error instanceof Error && error.message) || t.community.failed, "error");
    } finally {
      setBusy(false);
      setOpen(false);
    }
  };

  const item = "block w-full px-3.5 py-2 text-left text-sm hover:bg-page cursor-pointer disabled:opacity-50";

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={t.community.menu}
        aria-expanded={open}
        className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-page hover:text-brand cursor-pointer"
      >
        <DotsVertical size={16} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full z-40 mt-1 min-w-44 overflow-hidden rounded-lg border border-line bg-white py-1 shadow-sm">
            {canModerate && !commentUid && (
              <button type="button" disabled={busy} onClick={() => act(pinned ? "unpin" : "pin")} className={item}>
                {pinned ? t.community.unpin : t.community.pin}
              </button>
            )}
            {canModerate && (
              <>
                <button type="button" disabled={busy} onClick={() => act("hide")} className={item}>{t.community.hide}</button>
                <button type="button" disabled={busy} onClick={() => { setOpen(false); setRemoving(true); }} className={`${item} text-red-700`}>{t.community.remove}</button>
              </>
            )}
            {canReport && (
              <button type="button" onClick={() => { setOpen(false); setReporting(true); }} className={item}>{t.community.report}</button>
            )}
          </div>
        </>
      )}

      {reporting && (
        <ReportModal postUid={postUid} commentUid={commentUid} onClose={() => setReporting(false)} onHidden={() => onChanged("gone")} />
      )}
      {removing && (
        <Modal
          title={t.community.remove}
          onClose={() => setRemoving(false)}
          size="sm"
          footer={
            <>
              <button type="button" onClick={() => setRemoving(false)} className={btnPlain}>{t.dash.cancel}</button>
              <button type="button" disabled={busy} onClick={() => act("remove")} className={btnDanger}>{t.community.remove}</button>
            </>
          }
        >
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-semibold">{t.community.removeReason}</span>
            <input autoFocus maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} className={FIELD} />
          </label>
        </Modal>
      )}
    </div>
  );
}
