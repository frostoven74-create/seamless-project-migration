import { Link } from "@tanstack/react-router";
import { NAV } from "./nav";
import { useReveal } from "./useReveal";
import type { NavTo } from "./guide";
import { pad } from "@/features/sdg/sdgs";

/**
 * Homepage quick access: one card per section, each with a short description and a
 * highlighted button that opens it. Order and numbering come from NAV so the cards,
 * the header index and the guide can never drift apart.
 */
const COPY: Record<NavTo, { line: string; cta: string }> = {
  "/discover": {
    line: "See the 17 goals as one system: what reinforces what, and where the trade-offs are.",
    cta: "Start here",
  },
  "/planet": {
    line: "Walk the tree: problems at the roots, the goals on the branches, verified milestones as leaves.",
    cta: "Open the tree",
  },
  "/sdgs": {
    line: "Search all 169 official targets and their indicator entries, shown verbatim from the UN.",
    cta: "Explore goals",
  },
  "/ripple": {
    line: "Describe one real problem and get causes to check, the goals it touches, and costed options.",
    cta: "Analyse a challenge",
  },
  "/passports": {
    line: "Turn that work into a plan you can print: targets, budget, stages, risks and evidence.",
    cta: "Read a passport",
  },
  "/ledger": {
    line: "Reported, under review, verified — three states that are never blurred together.",
    cta: "See the ledger",
  },
  "/atlas": {
    line: "Live World Bank values for every country, with your projects placed at country centres.",
    cta: "Open the atlas",
  },
  "/projects": {
    line: "Register what you will measure, then log readings, spend and evidence against a baseline.",
    cta: "Register a project",
  },
  "/about": {
    line: "Sources, the review checklist and the limits of this build, stated plainly.",
    cta: "Read the method",
  },
};

export function QuickAccess() {
  const ref = useReveal<HTMLElement>({ stagger: 0.05 });
  return (
    <section
      ref={ref}
      id="quick-access"
      aria-labelledby="quick-access-h"
      className="relative mx-auto max-w-[1400px] scroll-mt-20 px-5 pb-20 pt-16 md:px-10 md:pb-28 md:pt-24"
    >
      <div
        className="flex flex-wrap items-end justify-between gap-6 border-b border-hairline pb-6"
        data-reveal
      >
        <div>
          <p className="eyebrow">Quick access</p>
          <h2
            id="quick-access-h"
            className="mt-3 font-display text-4xl leading-none text-bone md:text-6xl"
          >
            Nine ways <em className="text-sprout">in.</em>
          </h2>
        </div>
        <p className="max-w-sm text-sm leading-relaxed text-lichen">
          Each section does one job. Pick where you are: understand the goals, map the data, plan
          the response, prove the result.
        </p>
      </div>

      <ul className="mt-8 grid border-l border-t border-hairline sm:grid-cols-2 lg:grid-cols-3">
        {NAV.map((n, i) => (
          <li key={n.to} data-reveal className="border-b border-r border-hairline">
            <div className="group relative flex h-full flex-col gap-3 p-6 transition-colors duration-500 hover:bg-forest/70 focus-within:bg-forest/70">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-mono text-xs tracking-[0.14em] text-sprout">
                  {pad(i + 1)}
                </span>
                <span className="text-right font-mono text-[10px] uppercase leading-tight tracking-[0.12em] text-lichen/70">
                  {n.note}
                </span>
              </div>
              <h3 className="font-display text-3xl leading-none text-bone md:text-4xl">
                {n.label}
              </h3>
              <p className="text-sm leading-relaxed text-lichen">{COPY[n.to].line}</p>
              <Link
                to={n.to}
                className="mt-auto inline-flex w-fit items-center gap-2 rounded-sm bg-sprout px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-void transition-colors duration-300 hover:bg-bone focus-visible:bg-bone"
              >
                {COPY[n.to].cta}
                <span
                  aria-hidden
                  className="transition-transform duration-500 ease-[var(--ease-organic)] group-hover:translate-x-1"
                >
                  →
                </span>
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
