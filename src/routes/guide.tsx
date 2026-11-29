import { createFileRoute, useRouter } from "@tanstack/react-router";
import { Stickman } from "@/components/site/Stickman";
import { GUIDE_STEPS } from "@/features/guide/tour";
import {
  GUIDE_LAST_INDEX,
  goToStep,
  restartGuide,
  startGuide,
  useGuide,
} from "@/features/guide/guide-store";
import { audio } from "@/features/audio/engine";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/guide")({
  head: () => ({
    meta: [
      { title: "Guided experience — EARTH//OS" },
      {
        name: "description",
        content:
          "An eight-part guided tour of the real EARTH//OS: the Living Tree, the official SDGs, the Ripple Engine, the AI analysis, a generated Solution Passport, the Earth Atlas and five illustrative projects.",
      },
      { property: "og:title", content: "Guided experience — EARTH//OS" },
      {
        property: "og:description",
        content: "Walk the actual product in eight sections, in about five minutes.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: GuidePage,
});

function GuidePage() {
  const guide = useGuide();
  const router = useRouter();
  const current = GUIDE_STEPS[Math.min(guide.index, GUIDE_LAST_INDEX)]!;

  function begin(index: number) {
    audio.unlock();
    audio.playEffect("confirm");
    const step = GUIDE_STEPS[index]!;
    if (guide.active && index === guide.index) {
      // Same step: the runner will not react to an unchanged index, so open the route directly.
      if (step.href) router.history.push(step.href);
      return;
    }
    startGuide(index);
    if (step.href) router.history.push(step.href);
  }

  return (
    <div className="mx-auto max-w-[1400px] px-5 pb-24 pt-24 md:px-10 md:pt-32">
      <section className="grid gap-8 border-b border-hairline pb-12 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-8">
          <p className="eyebrow text-sprout">Guided experience · 8 sections</p>
          <h1 className="mt-4 max-w-3xl font-display text-5xl leading-[0.94] text-bone md:text-7xl">
            Let Sprout show you <em className="text-sprout">the real product.</em>
          </h1>
          <p className="mt-5 max-w-2xl text-sm leading-relaxed text-lichen md:text-base">
            Eight stops through the actual pages: the Living Tree, the official SDGs, the Ripple
            Engine, a live AI analysis, a generated Solution Passport, the Earth Atlas and five
            illustrative projects. Each stop points at real controls and real data. Skip anything,
            close at any time.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => begin(guide.active ? guide.index : 0)}
              className="rounded-sm bg-sprout px-6 py-3 font-mono text-[11px] uppercase tracking-[0.14em] text-void transition-colors hover:bg-bone"
            >
              {guide.active ? `Resume at ${current.chapter} →` : "Begin the tour →"}
            </button>
            {guide.active && (
              <button
                type="button"
                onClick={() => {
                  restartGuide();
                  const first = GUIDE_STEPS[0]!;
                  if (first.href) router.history.push(first.href);
                }}
                className="rounded-sm border border-hairline px-5 py-3 font-mono text-[11px] uppercase tracking-[0.14em] text-bone transition-colors hover:border-sprout/60 hover:text-sprout"
              >
                Start from the beginning
              </button>
            )}
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                router.history.push("/");
              }}
              className="rounded-sm border border-hairline px-5 py-3 font-mono text-[11px] uppercase tracking-[0.14em] text-lichen transition-colors hover:border-sprout/50 hover:text-bone"
            >
              Back to EARTH//OS
            </a>
          </div>

          <p className="mt-5 font-mono text-[10px] uppercase leading-relaxed tracking-[0.12em] text-lichen/70">
            keyboard ← → move · esc close · p theatre mode · sound is off until you turn it on
          </p>
        </div>

        <div className="lg:col-span-4">
          <div className="relative mx-auto flex max-w-sm items-center gap-5 rounded-sm border border-sprout/25 bg-forest/40 p-5">
            <div
              aria-hidden
              className="size-24 shrink-0 rounded-full border border-hairline bg-void/70 p-1.5"
            >
              <Stickman />
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-sprout">
                Sprout
              </p>
              <p className="mt-2 text-sm leading-relaxed text-bone/90">
                “I'll keep the pace. You can take over any control at any point — nothing here is a
                recording.”
              </p>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="chapters-h" className="mt-12">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <h2 id="chapters-h" className="font-display text-3xl text-bone md:text-4xl">
            The eight sections
          </h2>
          <p className="text-xs text-lichen">
            Start anywhere — the tour adapts to the section you pick.
          </p>
        </div>

        <ol className="mt-6 grid gap-px border border-hairline bg-hairline md:grid-cols-2">
          {GUIDE_STEPS.map((s, i) => (
            <li key={s.id} className="bg-void">
              <div className="flex h-full flex-col gap-3 p-5">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-mono text-xs tracking-[0.14em] text-sprout">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  {guide.active && i === guide.index && (
                    <span className="rounded-sm border border-sprout/50 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] text-sprout">
                      in progress
                    </span>
                  )}
                </div>
                <h3 className="font-display text-2xl leading-tight text-bone">{s.chapter}</h3>
                <p className="text-sm leading-relaxed text-lichen">{s.blurb}</p>
                <button
                  type="button"
                  onClick={() => begin(i)}
                  className={cn(
                    "mt-auto w-fit font-mono text-[10px] uppercase tracking-[0.14em] transition-colors",
                    "text-sprout hover:text-bone",
                  )}
                >
                  Open this section →
                </button>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-12 grid gap-6 border-t border-hairline pt-8 md:grid-cols-3">
        <div>
          <p className="eyebrow">During a presentation</p>
          <p className="mt-2 text-sm leading-relaxed text-lichen">
            Theatre mode hides the site header, footer and corner guide. Progress stays visible and
            the arrow keys move between sections.
          </p>
        </div>
        <div>
          <p className="eyebrow">If something fails</p>
          <p className="mt-2 text-sm leading-relaxed text-lichen">
            The AI step can fail on a busy model. The page reports the reason, the pilot analysis
            below it still works, and you can retry without losing the scenario.
          </p>
        </div>
        <div>
          <p className="eyebrow">What is illustrative</p>
          <p className="mt-2 text-sm leading-relaxed text-lichen">
            The fifteen scenarios, the five projects and their numbers are hypothetical samples,
            labelled wherever they appear. Atlas values are live and keep their source and year.
          </p>
        </div>
      </section>
    </div>
  );
}
