"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Modal from "@/components/Modal";
import { btnDanger, btnPlain } from "@/lib/buttons";
import { useT } from "@/i18n/client";
import { en } from "@/i18n/en";
import { useToastStore } from "@/zustand/toastStore";

type Action = "terminate" | "keep" | "restore";

// The admin's three decisions about a product, used on the Reports and
// Products pages. Taking down asks for a reason, which the seller sees.
export default function ModerationActions({
  productUid,
  title,
  status,
  removedBy,
  openReports,
  onDone,
}: {
  productUid: string;
  title: string;
  status: string;
  removedBy?: string | null;
  openReports: number;
  onDone?: () => void;
}) {
  const t = useT();
  const router = useRouter();
  const addToast = useToastStore((s) => s.addToast);
  const [isPending, startTransition] = useTransition();
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState("");

  // Shown in the admin's language, saved in English so the seller can read
  // each one in their own language (see server-text.ts)
  const quickReasons = (["reasonFake", "reasonBanned", "reasonPhotos", "reasonSpam"] as const).map((key) => ({
    label: t.moderation[key],
    saved: en.moderation[key],
  }));
  const reasonToSave = () => quickReasons.find((quick) => quick.label === reason)?.saved ?? reason;

  const send = (action: Action) =>
    startTransition(async () => {
      try {
        const res = await fetch("/admin/api/products", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
          body: JSON.stringify({ productUid, action, reason: action === "terminate" ? reasonToSave() : undefined }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          addToast(data.error || t.admin.somethingWentWrongTry, "error");
          return;
        }
        addToast(action === "terminate" ? t.moderation.taken : action === "keep" ? t.moderation.kept : t.moderation.restored, "success");
        setAsking(false);
        setReason("");
        onDone?.();
        router.refresh();
      } catch {
        addToast(t.admin.noConnectionTryAgain, "error");
      }
    });

  if (status === "removed") {
    // Only a product Nashwa took down can come back; a seller's own deletion stays
    return removedBy === "admin" ? (
      <button type="button" disabled={isPending} onClick={() => send("restore")} className={btnPlain}>{t.moderation.restore}</button>
    ) : null;
  }

  return (
    <>
      <div className="flex flex-wrap justify-end gap-2">
        {(status === "under_review" || openReports > 0) && (
          <button type="button" disabled={isPending} onClick={() => send("keep")} className={btnPlain}>{t.moderation.keep}</button>
        )}
        <button type="button" disabled={isPending} onClick={() => setAsking(true)} className={btnDanger}>{t.moderation.terminate}</button>
      </div>

      {asking && (
        <Modal
          title={t.moderation.terminateTitle(title)}
          text={t.moderation.terminateText}
          onClose={() => !isPending && setAsking(false)}
          size="sm"
          footer={
            <>
              <button type="button" disabled={isPending} onClick={() => setAsking(false)} className={btnPlain}>{t.common.cancel}</button>
              <button type="button" disabled={isPending || !reason.trim()} onClick={() => send("terminate")} className={btnDanger}>
                {t.moderation.terminate}
              </button>
            </>
          }
        >
          <div className="flex flex-col gap-2.5">
            <label htmlFor={`reason-${productUid}`} className="text-sm font-semibold">{t.moderation.reason}</label>
            <div className="flex flex-wrap gap-1.5">
              {quickReasons.map(({ label }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => setReason(label)}
                  aria-pressed={reason === label}
                  className={`rounded-full border px-3 py-1 text-xs cursor-pointer ${reason === label ? "border-brand bg-brand/10 text-brand" : "border-line hover:border-brand"}`}
                >
                  {label}
                </button>
              ))}
            </div>
            <textarea
              id={`reason-${productUid}`}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              maxLength={300}
              rows={3}
              className="w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-brand"
            />
          </div>
        </Modal>
      )}
    </>
  );
}
