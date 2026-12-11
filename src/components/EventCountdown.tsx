"use client";

import { useEffect, useState } from "react";
import { useT } from "@/i18n/client";

interface EventCountdownProps {
  endsAt: string | Date;
}

export default function EventCountdown({ endsAt }: EventCountdownProps) {
  const t = useT();
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    expired: false,
  });

  useEffect(() => {
    const target = new Date(endsAt).getTime();

    const updateTimer = () => {
      const now = new Date().getTime();
      const diff = target - now;

      if (diff <= 0) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0, expired: true });
        return;
      }

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      setTimeLeft({ days, hours, minutes, seconds, expired: false });
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [endsAt]);

  if (timeLeft.expired) {
    return (
      <span className="text-2xs font-bold text-brand">
        {t.event.ended}
      </span>
    );
  }

  return (
    <div className="flex items-center gap-1.5 tabular-nums text-xs font-semibold text-brand">
      <span>{t.event.endsIn}</span>
      <span className="bg-brand/10 px-1.5 py-0.5 rounded text-brand">{t.event.days(timeLeft.days)}</span>
      <span className="bg-brand/10 px-1.5 py-0.5 rounded text-brand">{t.event.hours(timeLeft.hours)}</span>
      <span className="bg-brand/10 px-1.5 py-0.5 rounded text-brand">{t.event.minutes(timeLeft.minutes)}</span>
      <span className="bg-brand/10 px-1.5 py-0.5 rounded text-brand">{t.event.seconds(timeLeft.seconds)}</span>
    </div>
  );
}
