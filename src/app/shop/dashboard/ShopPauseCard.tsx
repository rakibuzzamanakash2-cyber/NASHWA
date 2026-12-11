"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PauseCircle, PlayCircle } from "@mynaui/icons-react";
import Field, { FIELD } from "@/components/Field";
import { btnPlain, btnPrimary } from "@/lib/buttons";
import { useToastStore } from "@/zustand/toastStore";
import { useLang, useT } from "@/i18n/client";
import { backOnText } from "@/lib/shopControls";

export interface PauseState {
  is_paused?: boolean | null;
  pause_note?: string | null;
  paused_until?: string | null;
  paused_now?: boolean | null;
}

async function sendPause(body: object) {
  const res = await fetch("/shop/api/pause", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, error: data.error as string | undefined };
}

// The strip shown on every tab while the shop is on a break
export function PausedBanner({ shop }: { shop: PauseState }) {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const addToast = useToastStore((state) => state.addToast);
  const [busy, setBusy] = useState(false);
  if (!shop.paused_now) return null;

  const reopen = async () => {
    setBusy(true);
    const { ok, error } = await sendPause({ paused: false });
    setBusy(false);
    if (!ok) return addToast(error || t.common.networkError, "error");
    addToast(t.controls.reopened, "success");
    router.refresh();
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
      <div className="flex items-start gap-3">
        <PauseCircle size={22} className="mt-0.5 shrink-0" />
        <div>
          <p className="font-bold">{t.controls.onBreak}</p>
          <p>{shop.paused_until ? t.controls.backOnLine(backOnText(shop.paused_until, lang)) : t.controls.noOrdersLine}</p>
        </div>
      </div>
      <button type="button" disabled={busy} onClick={reopen} className={btnPrimary}>
        <PlayCircle size={18} /> {t.controls.reopen}
      </button>
    </div>
  );
}

// Settings card: put the shop on a break, with a note and a "back on" date
export default function ShopPauseCard({ shop }: { shop: PauseState }) {
  const t = useT();
  const router = useRouter();
  const addToast = useToastStore((state) => state.addToast);
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState(shop.pause_note ?? "");
  const [backOn, setBackOn] = useState(shop.paused_until ?? "");
  const [busy, setBusy] = useState(false);
  const today = new Date().toISOString().slice(0, 10);

  const save = async (paused: boolean) => {
    setBusy(true);
    const { ok, error } = await sendPause(paused ? { paused, note, backOn } : { paused });
    setBusy(false);
    if (!ok) return addToast(error || t.common.networkError, "error");
    addToast(paused ? t.controls.pausedToast : t.controls.reopened, "success");
    setOpen(false);
    router.refresh();
  };

  return (
    <section className="card flex flex-col gap-3 p-4 md:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-base font-bold">{t.controls.breakTitle}</h2>
          <p className="text-sm text-muted">{shop.paused_now ? t.controls.breakOnText : t.controls.breakText}</p>
        </div>
        {shop.paused_now ? (
          <button type="button" disabled={busy} onClick={() => save(false)} className={btnPrimary}>
            <PlayCircle size={18} /> {t.controls.reopen}
          </button>
        ) : (
          !open && (
            <button type="button" onClick={() => setOpen(true)} className={btnPlain}>
              <PauseCircle size={18} /> {t.controls.takeBreak}
            </button>
          )
        )}
      </div>

      {open && !shop.paused_now && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save(true);
          }}
          className="flex flex-col gap-3 border-t border-line pt-3"
        >
          <Field label={t.controls.noteLabel}>
            <input maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t.controls.notePlaceholder} className={FIELD} />
          </Field>
          <Field label={t.controls.backOnLabel}>
            <input type="date" min={today} value={backOn} onChange={(e) => setBackOn(e.target.value)} className={`${FIELD} sm:max-w-56`} />
          </Field>
          <p className="text-xs text-muted">{t.controls.breakHint}</p>
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={busy} className={btnPrimary}>{t.controls.startBreak}</button>
            <button type="button" disabled={busy} onClick={() => setOpen(false)} className={btnPlain}>{t.common.cancel}</button>
          </div>
        </form>
      )}
    </section>
  );
}
