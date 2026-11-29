import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LivingPlanet } from "@/features/living-planet/LivingPlanet";
import { buildOverlay } from "@/features/living-planet/planet-data";
import { useStore } from "@/features/store/store";
import { QuickAccess } from "@/components/site/QuickAccess";
import { cn } from "@/lib/utils";

const filmModule = () => import("@/features/film/FilmStage");
const FilmStage = lazy(filmModule);
const StaticIntro = lazy(async () => ({ default: (await filmModule()).StaticIntro }));

const INTRO_KEY = "earthos.intro.seen";

export const Route = createFileRoute("/")({
  // ?intro=1 replays the film from anywhere in the site. Accepts 1 or "1" so the URL stays clean.
  validateSearch: (s: Record<string, unknown>): { intro?: 1 } =>
    String(s["intro"]) === "1" ? { intro: 1 } : {},
  head: () => ({
    meta: [
      { title: "EARTH//OS — The Living Planet" },
      { name: "description", content: "From problems to possibilities: explore the 17 UN SDGs as one living system and turn challenges into measurable action." },
      { property: "og:title", content: "EARTH//OS — The Living Planet" },
      { property: "og:description", content: "Explore the 17 UN SDGs as one living system and turn challenges into measurable action." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

type Intro = null | "animated" | "static";

function Home() {
  const state = useStore((s) => s);
  const overlay = useMemo(() => buildOverlay(state, true), [state]);
  const [intro, setIntro] = useState<Intro>(null);
  const [reduced, setReduced] = useState(false);
  const { intro: introParam } = Route.useSearch();
  const navigate = useNavigate();
  const dismissed = useRef(false);
  // The page opens on black — the film's first beat — instead of flashing the hero first.
  const [ready, setReady] = useState(false);

  // The introduction plays once per browser. It is never autoplayed for a visitor who has asked
  // for reduced motion; they get the still version instead. ?intro=1 asks for it explicitly.
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    let seen = false;
    try {
      seen = window.localStorage.getItem(INTRO_KEY) === "1";
    } catch {
      seen = false;
    }
    if (introParam === 1 || (!seen && !dismissed.current)) setIntro(mq.matches ? "static" : "animated");
    setReady(true);
  }, [introParam]);

  const enter = useCallback(() => {
    dismissed.current = true;
    try {
      window.localStorage.setItem(INTRO_KEY, "1");
    } catch {
      /* storage unavailable: the intro simply returns next visit */
    }
    setIntro(null);
    window.scrollTo({ top: 0, behavior: "auto" });
    if (introParam === 1) void navigate({ to: "/", search: {}, replace: true });
  }, [introParam, navigate]);

  const showHero = intro === null;

  return (
    <>
    <section className="relative flex h-[100svh] min-h-[620px] flex-col justify-end overflow-hidden">
      {showHero ? (
        <LivingPlanet selection={null} onSelect={() => undefined} overlay={overlay} view="3d" interactive={false} />
      ) : (
        <div aria-hidden className="absolute inset-0 bg-[image:var(--gradient-canopy)]" />
      )}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(to top, #020303 26%, rgba(2,3,3,0.94) 48%, rgba(2,3,3,0.62) 68%, rgba(2,3,3,0.18) 88%, rgba(2,3,3,0) 100%)",
        }}
      />

      <div
        className={cn(
          "relative mx-auto w-full max-w-[1400px] px-5 pb-12 transition-opacity duration-700 md:px-10 md:pb-16",
          ready ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      >
        <p className="eyebrow">EARTH//OS — The Living Planet</p>
        <h1 className="mt-4 max-w-4xl font-display text-6xl leading-[0.92] text-bone md:text-8xl">
          From problems <em className="text-sprout">to possibilities.</em>
        </h1>
        <p className="mt-4 max-w-xl text-sm leading-relaxed text-lichen md:text-base">
          Sustainability intelligence for schools and communities: the 17 UN Sustainable Development
          Goals as one connected system, and a real local challenge turned into a plan you can cost,
          measure and prove.
        </p>
        <div className="mt-6 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-3">
          <Link
            to="/planet"
            className="rounded-sm bg-sprout px-3 py-2.5 text-center font-mono text-[10px] uppercase leading-tight tracking-[0.12em] text-void sm:px-5 sm:py-3 sm:text-[11px] sm:tracking-[0.14em]"
          >
            Explore the Living Planet
          </Link>
          <Link
            to="/ripple"
            className="rounded-sm border border-hairline px-3 py-2.5 text-center font-mono text-[10px] uppercase leading-tight tracking-[0.12em] text-bone sm:px-5 sm:py-3 sm:text-[11px] sm:tracking-[0.14em]"
          >
            Analyse a challenge
          </Link>
          <Link
            to="/sdgs"
            className="rounded-sm border border-hairline px-3 py-2.5 text-center font-mono text-[10px] uppercase leading-tight tracking-[0.12em] text-bone sm:px-5 sm:py-3 sm:text-[11px] sm:tracking-[0.14em]"
          >
            Discover the SDGs
          </Link>
          <button
            type="button"
            onClick={() => setIntro(reduced ? "static" : "animated")}
            className="group flex items-center justify-center gap-2 rounded-sm border border-hairline px-3 py-2.5 text-center font-mono text-[10px] uppercase leading-tight tracking-[0.12em] text-biolume transition-colors hover:border-biolume/50 hover:text-bone sm:px-5 sm:py-3 sm:text-[11px] sm:tracking-[0.14em]"
          >
            <span aria-hidden className="inline-block size-1.5 shrink-0 rounded-full bg-biolume" />
            Watch the 45-second intro
          </button>
        </div>
        <p className="mt-5 max-w-xl text-[11px] leading-relaxed text-lichen/80">
          Not a United Nations product. Official SDG content is labelled; everything else says where
          it came from.
        </p>
        <a
          href="#quick-access"
          className="mt-6 inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-lichen transition-colors hover:text-sprout"
        >
          Quick access to all nine sections
          <span aria-hidden className="inline-block animate-bounce">↓</span>
        </a>
      </div>

      {intro !== null && (
        <Suspense fallback={<div className="fixed inset-0 z-[90] bg-void" />}>
          {intro === "animated" ? <FilmStage onEnter={enter} /> : <StaticIntro onEnter={enter} />}
        </Suspense>
      )}
    </section>
    <QuickAccess />
    </>
  );
}
