import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { NAV } from "./nav";
import { guideFor } from "./guide";
import { useGuide } from "@/features/guide/guide-store";

const COLLAPSE_KEY = "earthos.guide.hidden";
const TICKS = Array.from({ length: 17 }, (_, i) => i + 1);

/** A small stickman with the 17 SDG colours as a halo. Pure CSS animation, no runtime deps. */
function Stickman() {
  return (
    <svg viewBox="0 0 84 100" aria-hidden className="h-full w-full">
      <ellipse cx="42" cy="94" rx="15" ry="2.5" className="text-bone/10" fill="currentColor" />
      <g className="guide-bob">
        {TICKS.map((n) => (
          <line
            key={n}
            x1="42"
            y1="8"
            x2="42"
            y2="13"
            stroke={`var(--sdg-${n})`}
            strokeWidth="2.4"
            strokeLinecap="round"
            transform={`rotate(${((n - 1) * 360) / 17} 42 30)`}
          />
        ))}
        <circle
          cx="42"
          cy="30"
          r="11.5"
          fill="var(--void)"
          stroke="var(--bone)"
          strokeWidth="1.6"
        />
        <g
          className="guide-blink"
          style={{ transformOrigin: "42px 28px", transformBox: "view-box" }}
        >
          <circle cx="38" cy="28" r="1.3" fill="var(--bone)" />
          <circle cx="46" cy="28" r="1.3" fill="var(--bone)" />
        </g>
        <path
          d="M38.5 33.5 Q42 36.5 45.5 33.5"
          fill="none"
          stroke="var(--sprout)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <line
          x1="42"
          y1="41.5"
          x2="42"
          y2="64"
          stroke="var(--bone)"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M42 48 L32 56"
          fill="none"
          stroke="var(--bone)"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="32" cy="56" r="1.8" fill="var(--sprout)" />
        <g className="guide-arm" style={{ transformOrigin: "42px 47px", transformBox: "view-box" }}>
          <path
            d="M42 47 L53.5 39.5"
            fill="none"
            stroke="var(--bone)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="53.5" cy="39.5" r="1.8" fill="var(--sprout)" />
        </g>
        <path
          d="M42 64 L34 83"
          fill="none"
          stroke="var(--bone)"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M42 64 L50 83"
          fill="none"
          stroke="var(--bone)"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M34 83 L29.5 83.5"
          fill="none"
          stroke="var(--bone)"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M50 83 L54.5 83.5"
          fill="none"
          stroke="var(--bone)"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

/**
 * Site guide: a stickman in the corner who explains the current page in one or two
 * sentences, offers the next step, and can open the full section index.
 */
export function SiteGuide() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const tour = useGuide();
  const entry = useMemo(() => guideFor(pathname), [pathname]);
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(false);
  // Where the speech bubble still has room to breathe: wide viewports only. On smaller
  // screens it would sit on the page's own buttons and headings, so it waits behind the
  // character until someone taps.
  const wide = useRef(false);
  const hidden = useRef(false);
  const first = useRef(true);

  const sections = useMemo(
    () => NAV.map((n, i) => ({ ...n, step: String(i + 1).padStart(2, "0") })),
    [],
  );

  useEffect(() => {
    wide.current = window.matchMedia("(min-width: 1280px)").matches;
    try {
      hidden.current = window.localStorage.getItem(COLLAPSE_KEY) === "1";
    } catch {
      /* storage unavailable: the guide simply starts open */
    }
    setOpen(wide.current && !hidden.current);
    setMounted(true);
  }, []);

  // A new page starts a new sentence and closes any open index.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setIndex(false);
    setOpen(wide.current && !hidden.current);
  }, [pathname]);

  function collapse() {
    setOpen(false);
    setIndex(false);
    hidden.current = true;
    try {
      window.localStorage.setItem(COLLAPSE_KEY, "1");
    } catch {
      /* storage unavailable: it returns on the next page */
    }
  }

  function expand() {
    setOpen(true);
    hidden.current = false;
    try {
      window.localStorage.removeItem(COLLAPSE_KEY);
    } catch {
      /* storage unavailable */
    }
  }

  // The full guided tour has its own presenter; two guides at once would talk over each other.
  if (tour.active) return null;

  return (
    <div className="no-print pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-end px-4 pb-4 md:px-6 md:pb-6">
      <div className="pointer-events-auto flex max-w-[calc(100vw-1rem)] items-end justify-end gap-2 md:gap-3">
        {mounted && open && (
          <div
            key={pathname}
            className="guide-bubble mb-1 w-[min(19rem,calc(100vw-6.5rem))] rounded-sm border border-hairline bg-void/95 p-4 shadow-[0_18px_50px_-20px_rgba(0,0,0,0.95)] backdrop-blur-md"
          >
            <div className="flex items-baseline justify-between gap-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-sprout">
                Sprout · guide
              </p>
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-lichen/70">
                {entry.step === "00" ? "start here" : `${entry.step} / 09`}
              </span>
            </div>

            <p aria-live="polite" className="mt-2 text-sm leading-relaxed text-bone/90">
              {entry.say}
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
              <Link
                to={entry.cta.to}
                className="link-underline font-mono text-[10px] uppercase tracking-[0.14em] text-sprout hover:text-bone"
              >
                {entry.cta.label} →
              </Link>
              <Link
                to="/guide"
                className="font-mono text-[10px] uppercase tracking-[0.14em] text-biolume hover:text-bone"
              >
                Full tour
              </Link>
              <button
                type="button"
                onClick={() => setIndex((v) => !v)}
                aria-expanded={index}
                className="font-mono text-[10px] uppercase tracking-[0.14em] text-lichen hover:text-bone"
              >
                All sections
              </button>
              <button
                type="button"
                onClick={collapse}
                className="ml-auto font-mono text-[10px] uppercase tracking-[0.14em] text-lichen/70 hover:text-bone"
              >
                Hide
              </button>
            </div>

            {index && (
              <ol className="mt-3 max-h-60 overflow-y-auto border-t border-hairline pt-2">
                {sections.map((n) => {
                  const current = pathname === n.to || pathname.startsWith(`${n.to}/`);
                  return (
                    <li key={n.to}>
                      <Link
                        to={n.to}
                        onClick={() => setIndex(false)}
                        aria-current={current ? "page" : undefined}
                        className={cn(
                          "flex items-baseline gap-2.5 rounded-sm px-1 py-1.5 hover:bg-forest",
                          current && "bg-forest/70",
                        )}
                      >
                        <span className="font-mono text-[10px] text-sprout/80">{n.step}</span>
                        <span className="min-w-0">
                          <span
                            className={cn("block text-sm", current ? "text-sprout" : "text-bone")}
                          >
                            {n.label}
                          </span>
                          <span className="block text-[11px] leading-snug text-lichen/80">
                            {n.note}
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={open ? collapse : expand}
          aria-expanded={open}
          aria-label={open ? "Hide the site guide" : "Open the site guide"}
          title="Sprout — your guide"
          className="relative flex size-16 shrink-0 items-center justify-center rounded-full border border-hairline bg-void/80 p-1 text-bone backdrop-blur transition-colors hover:border-sprout/60 md:size-20"
        >
          <Stickman />
          {!open && (
            <span
              aria-hidden
              className="absolute -right-0.5 -top-0.5 flex size-5 items-center justify-center rounded-full border border-sprout/50 bg-void font-mono text-[10px] text-sprout"
            >
              ?
            </span>
          )}
        </button>
      </div>
    </div>
  );
}
