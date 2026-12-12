"use client";

import { useState } from "react";
import Modal from "@/components/Modal";
import { FIELD } from "@/components/Field";
import { btnPlain, btnPrimary } from "@/lib/buttons";
import { useToastStore } from "@/zustand/toastStore";
import { useT } from "@/i18n/client";

const REASONS = ["spam", "rude", "scam", "not_allowed", "other"] as const;

// Report a post, or one comment on it
export default function ReportModal({
  postUid,
  commentUid,
  onClose,
  onHidden,
}: {
  postUid: string;
  commentUid?: string;
  onClose: () => void;
  /** The report was the one that hid the item */
  onHidden?: () => void;
}) {
  const t = useT();
  const addToast = useToastStore((s) => s.addToast);
  const [reason, setReason] = useState<(typeof REASONS)[number]>("spam");
  const [details, setDetails] = useState("");
  const [sending, setSending] = useState(false);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch("/api/community/report", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
        body: JSON.stringify({ postUid, commentUid, reason, details }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || t.community.failed);
      addToast(data.hidden ? t.community.reportedHidden : t.community.reported, "success");
      if (data.hidden) onHidden?.();
      onClose();
    } catch (error) {
      addToast((error instanceof Error && error.message) || t.community.failed, "error");
    } finally {
      setSending(false);
    }
  };

  return (
    <Modal
      title={t.community.reportTitle}
      text={t.community.reportText}
      onClose={onClose}
      size="sm"
      footer={
        <>
          <button type="button" onClick={onClose} className={btnPlain}>{t.dash.cancel}</button>
          <button type="submit" form="report-form" disabled={sending} className={btnPrimary}>{t.community.reportSend}</button>
        </>
      }
    >
      <form id="report-form" onSubmit={send} className="flex flex-col gap-2">
        {REASONS.map((r) => (
          <label key={r} className="flex items-center gap-2.5 rounded-lg border border-line px-3 py-2.5 text-sm cursor-pointer has-[:checked]:border-brand">
            <input type="radio" name="reason" value={r} checked={reason === r} onChange={() => setReason(r)} className="accent-brand" />
            {t.community.reasons[r]}
          </label>
        ))}
        {reason === "other" && (
          <input
            required
            autoFocus
            maxLength={250}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder={t.community.reportDetails}
            aria-label={t.community.reportDetails}
            className={FIELD}
          />
        )}
      </form>
    </Modal>
  );
}
