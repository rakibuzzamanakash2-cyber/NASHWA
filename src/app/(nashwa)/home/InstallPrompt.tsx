"use client";

import { useEffect, useState } from "react";
import { Download } from "@mynaui/icons-react";
import { useT } from "@/i18n/client";

// The browser's "add to home screen" event. Chrome and Edge on Android send
// it; Safari doesn't, so iPhones never see this card.
interface InstallEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const HIDDEN_KEY = "nashwa-install-hidden";

// A small card on phones offering to install Nashwa as an app
export default function InstallPrompt() {
  const t = useT();
  const [event, setEvent] = useState<InstallEvent | null>(null);

  useEffect(() => {
    try {
      if (localStorage.getItem(HIDDEN_KEY)) return;
    } catch {
      // storage can be blocked; then the card just shows again next time
    }
    const keep = (e: Event) => {
      e.preventDefault();
      setEvent(e as InstallEvent);
    };
    const installed = () => setEvent(null);
    window.addEventListener("beforeinstallprompt", keep);
    window.addEventListener("appinstalled", installed);
    return () => {
      window.removeEventListener("beforeinstallprompt", keep);
      window.removeEventListener("appinstalled", installed);
    };
  }, []);

  if (!event) return null;

  const hide = () => {
    try {
      localStorage.setItem(HIDDEN_KEY, "1");
    } catch {
      // nothing to do
    }
    setEvent(null);
  };

  const install = async () => {
    await event.prompt();
    await event.userChoice.catch(() => null);
    setEvent(null);
  };

  return (
    <div className="card md:hidden flex items-center gap-3 px-3.5 py-3">
      <Download size={22} className="shrink-0 text-brand" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold leading-tight">{t.install.title}</p>
        <p className="text-xs text-muted leading-snug">{t.install.text}</p>
      </div>
      <button type="button" onClick={hide} className="shrink-0 text-xs text-muted cursor-pointer hover:text-brand">
        {t.install.later}
      </button>
      <button
        type="button"
        onClick={install}
        className="shrink-0 px-3 py-1.5 rounded-lg bg-brand text-white text-sm font-semibold cursor-pointer hover:bg-brand-dark"
      >
        {t.install.button}
      </button>
    </div>
  );
}
