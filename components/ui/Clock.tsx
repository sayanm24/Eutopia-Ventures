"use client";

import { useEffect, useState } from "react";

/** Current time, ticking every second. `null` until mounted (avoids hydration mismatch). */
export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    // first tick on mount, then align to the interval
    const t0 = setTimeout(() => setNow(new Date()), 0);
    const id = setInterval(() => setNow(new Date()), intervalMs);
    return () => {
      clearTimeout(t0);
      clearInterval(id);
    };
  }, [intervalMs]);
  return now;
}

export function formatTime(d: Date, timeZone?: string, withSeconds = false) {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    second: withSeconds ? "2-digit" : undefined,
    hour12: false,
    timeZone,
  }).format(d);
}

export function TimeIn({
  timeZone,
  suffix,
  className = "",
}: {
  timeZone?: string;
  suffix?: string;
  className?: string;
}) {
  const now = useNow(15000);
  return (
    <span className={`font-mono tabular-nums ${className}`} suppressHydrationWarning>
      {now ? formatTime(now, timeZone) : "--:--"}
      {suffix ? ` ${suffix}` : ""}
    </span>
  );
}
