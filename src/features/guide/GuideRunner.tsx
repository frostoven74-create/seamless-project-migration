import { useRouter, useRouterState } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Stickman } from "@/components/site/Stickman";
import { audio } from "@/features/audio/engine";
import {
  GUIDE_LAST_INDEX,
  exitGuide,
  goToStep,
  nextStep,
  previousStep,
  restartGuide,
  setPresentation,
  useGuide,
} from "./guide-store";
import { GUIDE_STEPS } from "./tour";
import { cn } from "@/lib/utils";

type Box = { top: number; left: number; width: number; height: number };

function rectOf(el: Element): Box {
  const r = el.getBoundingClientRect();
  return { top: r.top, left: r.left, width: r.width, height: r.height };
}

/**
 * The guided experience.
 *
 * It lives in the root so it survives the route changes it makes itself, and it only ever points
 * at real controls: the spotlight measures the actual element, and an action clicks the actual
 * button. Skipping a section, closing the guide and leaving at any point are always available.
 */
export function GuideRunner() {
  const guide = useGuide();
  const router = useRouter();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [mounted, setMounted] = useState(false);
  const [box, setBox] = useState<Box | null>(null);
  const [missing, setMissing] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);

  const step = GUIDE_STEPS[Math.min(guide.index, GUIDE_LAST_INDEX)]!;
  const revealed = useMemo(
    () => (step.reveal && pathname.startsWith(step.reveal.pathStarts) ? step.reveal : null),
    [step, pathname],
  );
  const say = revealed ? revealed.say : step.say;

  useEffect(() => setMounted(true), []);

  // Theatre mode hides the site chrome, so a projector sees the product without navigation clutter.
  // The data attribute also reserves room so page content can scroll clear of the presenter.
  useEffect(() => {
    if (!mounted) return;
    const root = document.documentElement;
    if (guide.active && guide.presentation) root.dataset["presentation"] = "on";
    else delete root.dataset["presentation"];
    if (guide.active) root.dataset["guide"] = "on";
    else delete root.dataset["guide"];
    return () => {
      delete root.dataset["presentation"];
      delete root.dataset["guide"];
    };
  }, [mounted, guide.active, guide.presentation]);

  // Every step opens its real route. The guide never renders its own version of a page.
  useEffect(() => {
    if (!guide.active) return;
    if (pathname === "/guide") return;
    const href = step.href;
    if (!href) return;
    const target = href.split("?")[0]!;
    if (pathname === target) return;
    router.history.push(href);
    // pathname is deliberately not a dependency: a secondary link must not be undone.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guide.active, guide.index]);

  // Find the real element, bring it into view and light it up. Retries while lazy pages mount.
  useEffect(() => {
    if (!mounted || !guide.active || pathname === "/guide") {
      setBox(null);
      return;
    }
    const selector = revealed ? revealed.target : step.target;
    if (!selector) {
      setBox(null);
      setMissing(false);
      return;
    }

    let timer: number | undefined;
    let tries = 0;
    let el: Element | null = null;
    let cancelled = false;

    const measure = () => {
      if (cancelled || !el) return;
      setBox(rectOf(el));
    };

    /**
     * On a phone the presenter is a tall bottom sheet, so centring alone can leave the control to
     * explain underneath it. Scroll the actual control (or the section) clear of the presenter.
     */
    const keepClear = (focus: Element) => {
      const stage = document.querySelector('[aria-label="Guided tour presenter"]');
      if (!stage) return;
      const stageTop = stage.getBoundingClientRect().top;
      const rect = focus.getBoundingClientRect();
      const safeBottom = stageTop - 18;
      const safeTop = 96;
      if (rect.bottom > safeBottom) {
        window.scrollBy({ top: rect.bottom - safeBottom + 18, behavior: "smooth" });
      } else if (rect.top < safeTop) {
        window.scrollBy({ top: rect.top - safeTop - 18, behavior: "smooth" });
      }
    };

    const timers: number[] = [];
    /** A control inside a lazily-loaded panel may not exist yet: bring it clear once it does. */
    const watchControl = (el_: Element, triesLeft = 40): number | undefined => {
      if (cancelled || !step.action) return undefined;
      const control = document.querySelector(step.action.selector);
      if (control) {
        control.scrollIntoView({ block: "center", inline: "nearest", behavior: "smooth" });
        timers.push(window.setTimeout(() => keepClear(control), 380));
        return undefined;
      }
      if (triesLeft <= 0) return undefined;
      return window.setTimeout(() => watchControl(el_, triesLeft - 1), 400);
    };

    const find = () => {
      if (cancelled) return;
      el = document.querySelector(selector);
      if (el) {
        el.classList.add("guide-target");
        const control = (step.action ? document.querySelector(step.action.selector) : null) ?? el;
        control.scrollIntoView({ block: "center", inline: "nearest", behavior: "smooth" });
        setMissing(false);
        measure();
        timers.push(window.setTimeout(() => keepClear(control), 380));
        timers.push(window.setTimeout(measure, 340));
        timers.push(window.setTimeout(measure, 980));
        const watch = watchControl(el);
        if (watch) timers.push(watch);
        window.addEventListener("scroll", measure, { passive: true });
        window.addEventListener("resize", measure);
        return;
      }
      tries += 1;
      if (tries < 45) timer = window.setTimeout(find, 140);
      else setMissing(true);
    };
    find();

    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
      for (const t of timers) window.clearTimeout(t);
      el?.classList.remove("guide-target");
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, [mounted, guide.active, guide.index, pathname, revealed, step]);

  // Stage-level sound cues, only when the visitor has opted in.
  const previousIndex = useRef<number | null>(null);
  useEffect(() => {
    if (!mounted || !guide.active) return;
    if (previousIndex.current !== null && previousIndex.current !== guide.index) {
      audio.playEffect(guide.index > previousIndex.current ? "select" : "back");
    }
    previousIndex.current = guide.index;
  }, [mounted, guide.active, guide.index]);

  const advance = useCallback(() => {
    audio.playEffect("select");
    nextStep();
  }, []);

  const back = useCallback(() => {
    audio.playEffect("back");
    previousStep();
  }, []);

  const close = useCallback(() => {
    audio.playEffect("back");
    exitGuide();
  }, []);

  const runAction = useCallback(() => {
    if (!step.action) return;
    const el = document.querySelector(step.action.selector);
    if (el instanceof HTMLElement) {
      el.scrollIntoView({ block: "center", behavior: "smooth" });
      el.focus({ preventScroll: true });
      el.click();
      audio.playEffect("confirm");
    }
  }, [step]);

  const jump = useCallback(
    (to: string) => {
      audio.playEffect("select");
      router.history.push(to);
    },
    [router],
  );

  // Keyboard: arrows move, Escape leaves, P toggles theatre. Typing is never hijacked.
  useEffect(() => {
    if (!mounted || !guide.active) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        advance();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        back();
      } else if (e.key === "Escape") {
        e.preventDefault();
        close();
      } else if (e.key.toLowerCase() === "p" && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        setPresentation(!guide.presentation);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mounted, guide.active, guide.presentation, advance, back, close]);

  if (!mounted || !guide.active) return null;
  if (pathname === "/guide") return null;

  const isClosing = step.id === "closing";
  const progress = ((guide.index + 1) / GUIDE_STEPS.length) * 100;

  return (
    <>
      {isClosing ? (
        <ClosingCard
          onExit={() => {
            exitGuide();
            router.history.push("/");
          }}
          onReplay={() => {
            audio.playEffect("confirm");
            restartGuide();
          }}
          onBack={back}
        />
      ) : (
        <>
          {/* Spotlight: a frame around the real element, never a copy of it. */}
          {box && (
            <div
              aria-hidden
              className="guide-spotlight pointer-events-none fixed z-[80]"
              style={{
                top: Math.max(8, box.top - 8),
                left: Math.max(8, box.left - 8),
                width: box.width + 16,
                height: box.height + 16,
              }}
            >
              <span className="guide-spotlight-label">
                {String(guide.index + 1).padStart(2, "0")}
              </span>
            </div>
          )}

          {/* Progress rail: every section is reachable, none is compulsory. */}
          <div className="pointer-events-none fixed inset-x-0 top-0 z-[85] px-3 pt-2 md:px-6">
            <div className="pointer-events-auto mx-auto flex max-w-[1400px] items-center gap-2 rounded-sm border border-sprout/25 bg-void/90 px-2.5 py-1.5 backdrop-blur-md">
              <span className="hidden shrink-0 font-mono text-[10px] uppercase tracking-[0.14em] text-sprout sm:inline">
                Guided experience
              </span>
              <span className="shrink-0 font-mono text-[10px] tabular-nums text-bone">
                {String(guide.index + 1).padStart(2, "0")}
                <span className="text-lichen/60">
                  {" "}
                  / {String(GUIDE_STEPS.length).padStart(2, "0")}
                </span>
              </span>
              <div
                className="relative h-1 flex-1 overflow-hidden rounded-full bg-bone/10"
                role="progressbar"
                aria-label="Guided tour progress"
                aria-valuemin={1}
                aria-valuemax={GUIDE_STEPS.length}
                aria-valuenow={guide.index + 1}
              >
                <span
                  className="absolute inset-y-0 left-0 bg-sprout transition-[width] duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="hidden items-center gap-1 lg:flex">
                {GUIDE_STEPS.map((s, i) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => goToStep(i)}
                    aria-label={`Go to section ${i + 1}: ${s.chapter}`}
                    aria-current={i === guide.index ? "step" : undefined}
                    title={s.chapter}
                    className={cn(
                      "size-2 rounded-full border transition-colors",
                      i === guide.index
                        ? "border-sprout bg-sprout"
                        : i < guide.index
                          ? "border-sprout/40 bg-sprout/30"
                          : "border-bone/25 bg-transparent hover:border-sprout/70",
                    )}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  audio.playEffect("back");
                  restartGuide();
                  const first = GUIDE_STEPS[0];
                  if (first?.href) router.history.push(first.href);
                }}
                aria-label="Restart the guided experience"
                title="Restart from the Living Tree"
                className="shrink-0 rounded-sm border border-hairline px-2 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-lichen transition-colors hover:border-sprout/50 hover:text-bone"
              >
                ↻
              </button>
              <button
                type="button"
                onClick={() => setPresentation(!guide.presentation)}
                aria-pressed={guide.presentation}
                title="Theatre mode hides the site header, footer and guide bubble (P)"
                className={cn(
                  "shrink-0 rounded-sm border px-2 py-1 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors",
                  guide.presentation
                    ? "border-sprout/60 bg-sprout/15 text-sprout"
                    : "border-hairline text-lichen hover:border-sprout/50 hover:text-bone",
                )}
              >
                Theatre
              </button>
              <button
                type="button"
                onClick={close}
                aria-label="Close the guided experience"
                title="Close (Esc)"
                className="shrink-0 rounded-sm border border-hairline px-2 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-lichen transition-colors hover:border-destructive/60 hover:text-bone"
              >
                Close ✕
              </button>
            </div>
          </div>

          {/* The presenter. */}
          <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[86] px-3 pb-3 md:px-6 md:pb-5">
            <section
              ref={stageRef}
              aria-label="Guided tour presenter"
              className={cn(
                "guide-bubble pointer-events-auto mx-auto w-full max-w-[74rem] rounded-sm border border-sprout/25 bg-void/95 shadow-[0_24px_70px_-24px_rgba(0,0,0,0.95)] backdrop-blur-xl",
                guide.presentation && "max-w-[88rem] border-sprout/40",
              )}
            >
              <div className="flex max-h-[52svh] items-start gap-2.5 overflow-y-auto p-3 md:max-h-none md:gap-5 md:overflow-visible md:p-5">
                <div
                  aria-hidden
                  className={cn(
                    "shrink-0 rounded-full border border-hairline bg-forest/60 p-1",
                    guide.presentation ? "size-16 md:size-24" : "size-11 md:size-[4.5rem]",
                  )}
                >
                  <Stickman />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-sprout">
                      Sprout · {step.chapter}
                    </p>
                    <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-lichen/70">
                      section {guide.index + 1} of {GUIDE_STEPS.length}
                    </p>
                  </div>

                  <div aria-live="polite" className="mt-1.5 space-y-1.5 md:space-y-2">
                    {say.map((line) => (
                      <p
                        key={line}
                        className={cn(
                          "leading-relaxed text-bone/90",
                          guide.presentation
                            ? "text-[15px] leading-relaxed md:text-lg"
                            : "text-[13px] leading-snug md:text-[15px] md:leading-relaxed",
                        )}
                      >
                        {line}
                      </p>
                    ))}
                  </div>

                                      {(revealed?.terms ?? step.terms) && (
                    <ul className="mt-2 hidden flex-wrap gap-1.5 sm:flex md:mt-3">
                      {(revealed?.terms ?? step.terms ?? []).map((t) => (
                        <li
                          key={t}
                          className="rounded-sm border border-hairline px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-lichen"
                        >
                          {t}
                        </li>
                      ))}
                    </ul>
                  )}

                  {missing && !revealed && (
                    <p className="mt-2 text-xs text-gold">
                      This section is still loading — the page below is the real one.
                    </p>
                  )}

                  <div className="mt-3 flex flex-wrap items-center gap-2 md:mt-3.5">
                    <button
                      type="button"
                      onClick={back}
                      disabled={guide.index === 0}
                      className="rounded-sm border border-hairline px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-bone transition-colors hover:border-sprout/60 hover:text-sprout disabled:cursor-not-allowed disabled:opacity-40 md:px-3 md:py-2"
                    >
                      ← Back
                    </button>

                    {step.action && !revealed && (
                      <button
                        type="button"
                        onClick={runAction}
                        className="rounded-sm bg-sprout px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-void transition-colors hover:bg-bone md:px-3.5 md:py-2"
                      >
                        {step.action.label} →
                      </button>
                    )}

                    {step.secondary && !revealed && (
                      <button
                        type="button"
                        onClick={() => jump(step.secondary!.href)}
                        className="rounded-sm border border-biolume/40 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.12em] text-biolume transition-colors hover:border-biolume hover:text-bone"
                      >
                        {step.secondary.label}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={advance}
                      className="rounded-sm border border-sprout/50 bg-sprout/10 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-sprout transition-colors hover:bg-sprout hover:text-void md:px-3.5 md:py-2"
                    >
                      {guide.index === GUIDE_LAST_INDEX - 1 ? "Finish" : "Next"} →
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        audio.playEffect("select");
                        nextStep();
                      }}
                      className="font-mono text-[10px] uppercase tracking-[0.12em] text-lichen/80 transition-colors hover:text-bone"
                    >
                      Skip step
                    </button>

                    <span className="ml-auto hidden font-mono text-[10px] uppercase tracking-[0.1em] text-lichen/60 md:inline">
                      ← → move · esc close · p theatre
                    </span>
                  </div>

                                    {step.action?.note && !revealed && (
                    <p className="mt-1.5 hidden text-[11px] leading-relaxed text-lichen/70 sm:block">
                      {step.action.note}
                    </p>
                  )}
                </div>
              </div>
            </section>
          </div>
        </>
      )}
    </>
  );
}

function ClosingCard({
  onExit,
  onReplay,
  onBack,
}: {
  onExit: () => void;
  onReplay: () => void;
  onBack: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Closing — EARTH//OS"
      className="closing-card fixed inset-0 z-[95] overflow-y-auto bg-void"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(120% 90% at 50% 118%, rgba(28,86,88,0.55) 0%, rgba(7,17,13,0.6) 45%, #020303 78%)",
        }}
      />
      <div aria-hidden className="closing-planet pointer-events-none absolute left-1/2 top-[38%]" />
      <div aria-hidden className="grain pointer-events-none absolute inset-0 opacity-60" />

      <button
        type="button"
        onClick={onExit}
        aria-label="Close the guided experience"
        className="absolute right-5 top-5 z-10 rounded-sm border border-hairline bg-void/70 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-lichen backdrop-blur transition-colors hover:border-sprout/50 hover:text-bone md:right-10 md:top-8"
      >
        Close ✕
      </button>

      <div className="relative mx-auto flex min-h-full max-w-[1200px] flex-col justify-center px-6 py-20 md:px-12">
        <p className="eyebrow text-sprout">The closing frame</p>
        <h2 className="mt-6 max-w-4xl font-display text-[10vw] leading-[0.9] text-bone sm:text-6xl md:text-7xl xl:text-8xl">
          Our planet's challenges are connected.
          <br />
          <em className="text-sprout">Our solutions should be too.</em>
        </h2>

        <p className="mt-8 font-mono text-xs uppercase tracking-[0.2em] text-bone">
          EARTH<span className="text-sprout">//</span>OS
          <span className="ml-3 text-lichen">— From problems to possibilities.</span>
        </p>

        <div className="mt-10 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onExit}
            className="rounded-sm bg-sprout px-6 py-3 font-mono text-[11px] uppercase tracking-[0.14em] text-void transition-colors hover:bg-bone"
          >
            Explore EARTH//OS →
          </button>
          <button
            type="button"
            onClick={onReplay}
            className="rounded-sm border border-hairline px-6 py-3 font-mono text-[11px] uppercase tracking-[0.14em] text-bone transition-colors hover:border-sprout/60 hover:text-sprout"
          >
            Replay guided experience
          </button>
          <button
            type="button"
            onClick={onBack}
            className="rounded-sm border border-hairline px-4 py-3 font-mono text-[11px] uppercase tracking-[0.14em] text-lichen transition-colors hover:border-sprout/50 hover:text-bone"
          >
            ← Back to projects
          </button>
        </div>

        <p className="mt-10 max-w-xl text-xs leading-relaxed text-lichen/80">
          Everything shown in this tour was the live product. Figures from the illustrative projects
          and passports are hypothetical samples and are labelled as such; the Atlas values are read
          from the World Bank and keep their year and indicator code.
        </p>
      </div>
    </div>
  );
}
