"use client";

import { useEffect, useState } from "react";

interface EventCountdownProps {
  endsAt: string | Date;
}

export default function EventCountdown({ endsAt }: EventCountdownProps) {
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
        This event has ended
      </span>
    );
  }

  return (
    <div className="flex items-center gap-1.5 tabular-nums text-xs font-semibold text-brand">
      <span>Ends in</span>
      <span className="bg-brand/10 px-1.5 py-0.5 rounded text-brand">{timeLeft.days}d</span>
      <span className="bg-brand/10 px-1.5 py-0.5 rounded text-brand">{timeLeft.hours}h</span>
      <span className="bg-brand/10 px-1.5 py-0.5 rounded text-brand">{timeLeft.minutes}m</span>
      <span className="bg-brand/10 px-1.5 py-0.5 rounded text-brand">{timeLeft.seconds}s</span>
    </div>
  );
}
