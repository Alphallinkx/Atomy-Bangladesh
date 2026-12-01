"use client";

import { useEffect, useState } from "react";

import type { Locale } from "@/i18n/routing";

export function Countdown({
  target,
  locale,
  label,
  units,
}: {
  target: number;
  locale: Locale;
  label: string;
  units: string[];
}) {
  const [seconds, setSeconds] = useState<number | null>(null);

  useEffect(() => {
    const update = () => setSeconds(Math.ceil((target - Date.now()) / 1000));
    const start = window.setTimeout(update, 0);
    const interval = window.setInterval(update, 1000);
    return () => {
      window.clearTimeout(start);
      window.clearInterval(interval);
    };
  }, [target]);

  if (seconds !== null && seconds <= 0) return null;
  const number = new Intl.NumberFormat(locale, { minimumIntegerDigits: 2 });
  return (
    <div className="countdown" aria-label={label}>
      <span>{label}</span>
      {[
        Math.floor((seconds ?? 0) / 86400),
        Math.floor((seconds ?? 0) / 3600) % 24,
        Math.floor((seconds ?? 0) / 60) % 60,
        (seconds ?? 0) % 60,
      ].map((value, index) => (
        <div key={units[index]}>
          <strong>{seconds === null ? "–" : number.format(value)}</strong>
          <small>{units[index]}</small>
        </div>
      ))}
    </div>
  );
}
