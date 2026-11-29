import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/** UTC clock: rendered after hydration so the server markup never disagrees with the browser. */
export function utcClock(d = new Date()) {
  return d.toISOString().slice(11, 19);
}

export function LiveClock({ className }: { className?: string }) {
  const [now, setNow] = useState<string | null>(null);

  useEffect(() => {
    const tick = () => setNow(utcClock());
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-lichen",
        className,
      )}
      title="Current UTC time in this browser tab"
    >
      <span aria-hidden className="size-1 animate-pulse rounded-full bg-sprout" />
      <span className="tabular-nums">{now ?? "--:--:--"} UTC</span>
    </span>
  );
}

/**
 * Age of a timestamp that keeps ticking. `at` is a client timestamp such as
 * `dataUpdatedAt` from React Query; it is empty until the data has actually arrived.
 */
export function LiveAge({
  at,
  label = "checked",
  className,
}: {
  at?: number | null;
  label?: string;
  className?: string;
}) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);

  if (!at) return <span className={className}>not yet</span>;

  const secs = now === null ? 0 : Math.max(0, Math.round((now - at) / 1000));
  const text = secs < 5 ? "just now" : secs < 90 ? `${secs} s ago` : `${Math.round(secs / 60)} min ago`;

  return (
    <span className={className}>
      {label} {text}
    </span>
  );
}
