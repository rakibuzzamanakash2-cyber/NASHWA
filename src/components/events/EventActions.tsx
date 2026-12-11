"use client";

import { useState } from "react";
import Link from "next/link";
import { Calendar, CheckCircle, Share, Star } from "@mynaui/icons-react";
import { btnPlain, btnPrimary } from "@/lib/buttons";
import { useToastStore } from "@/zustand/toastStore";
import { shareLink, useLang, useT } from "@/i18n/client";

interface EventActionsProps {
  eventUid: string;
  title: string;
  over: boolean;
  signedIn: boolean;
  initialGoing: boolean;
  initialCount: number;
  googleUrl: string;
}

// "I'm going", add to calendar and share
export default function EventActions({ eventUid, title, over, signedIn, initialGoing, initialCount, googleUrl }: EventActionsProps) {
  const t = useT();
  const lang = useLang();
  const addToast = useToastStore((state) => state.addToast);
  const [going, setGoing] = useState(initialGoing);
  const [count, setCount] = useState(initialCount);
  const [busy, setBusy] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);

  const toggle = async () => {
    setBusy(true);
    try {
      const res = await fetch(`/api/events/${eventUid}/interest`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
        body: JSON.stringify({ going: !going }),
      });
      const data = await res.json();
      if (!res.ok) return addToast(data.error || t.common.networkError, "error");
      setGoing(data.going);
      setCount(data.count);
      addToast(data.going ? t.events.goingToast : t.events.notGoingToast, "success");
    } catch {
      addToast(t.common.networkError, "error");
    } finally {
      setBusy(false);
    }
  };

  const share = async () => {
    const url = shareLink(`/feasts-events/${eventUid}`, lang);
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
    } catch {
      return; // the person closed the share sheet
    }
    await navigator.clipboard.writeText(url);
    addToast(t.card.linkCopied, "success");
  };

  return (
    <div className="flex flex-col gap-2">
      {!over && (
        signedIn ? (
          <button type="button" onClick={toggle} disabled={busy} aria-pressed={going} className={`${going ? btnPlain : btnPrimary} w-full py-3`}>
            {going ? <CheckCircle size={18} /> : <Star size={18} />} {going ? t.events.youreGoing : t.events.imGoing}
          </button>
        ) : (
          <Link href="/email" className={`${btnPrimary} w-full py-3`}>{t.events.signInToGo}</Link>
        )
      )}
      {count > 0 && <p className="text-center text-xs text-muted">{t.events.going(count)}</p>}

      <div className="grid grid-cols-2 gap-2">
        {!over && (
          <div className="relative">
            <button type="button" onClick={() => setCalendarOpen(!calendarOpen)} aria-expanded={calendarOpen} className={`${btnPlain} w-full`}>
              <Calendar size={18} /> {t.events.calendar}
            </button>
            {calendarOpen && (
              <div className="absolute left-0 top-full z-20 mt-1 flex w-56 flex-col overflow-hidden rounded-lg border border-line bg-white text-sm shadow-lg">
                <a href={googleUrl} target="_blank" rel="noopener noreferrer" onClick={() => setCalendarOpen(false)} className="px-3 py-2.5 hover:bg-page">{t.events.googleCalendar}</a>
                <a href={`/feasts-events/${eventUid}/calendar`} onClick={() => setCalendarOpen(false)} className="border-t border-line px-3 py-2.5 hover:bg-page">{t.events.phoneCalendar}</a>
              </div>
            )}
          </div>
        )}
        <button type="button" onClick={share} className={`${btnPlain} w-full ${over ? "col-span-2" : ""}`}>
          <Share size={18} /> {t.events.share}
        </button>
      </div>
    </div>
  );
}
