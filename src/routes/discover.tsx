import { Link, createFileRoute } from "@tanstack/react-router";
import { PageIntro } from "@/components/site/PageIntro";
import { Prov, PROV, type ProvKind } from "@/components/site/Prov";
import { GoalMark } from "@/components/site/GoalMark";
import { useReveal } from "@/components/site/useReveal";
import { InteractionExplorer } from "@/features/discover/InteractionExplorer";
import { GOALS, LINKS, TOTAL_INDICATORS, TOTAL_TARGETS, getGoal, pad } from "@/features/sdg/sdgs";
import { SOURCES } from "@/features/sdg/sources";
import { CATEGORIES } from "@/features/ripple-engine/pilot";

export const Route = createFileRoute("/discover")({
  head: () => ({
    meta: [
      { title: "Discover — why the 17 goals are one system · EARTH//OS" },
      {
        name: "description",
        content:
          "Sustainability problems are knots, not categories. Explore how the 17 UN Sustainable Development Goals interact, where trade-offs hide, and how EARTH//OS turns a local problem into measurable action.",
      },
      { property: "og:title", content: "Discover — why the 17 goals are one system · EARTH//OS" },
      {
        property: "og:description",
        content:
          "Explore the relationships between the SDGs, then follow one problem from its causes to reviewed evidence.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DiscoverPage,
});

const STEPS = [
  {
    n: "01",
    title: "Define the problem",
    body: "Describe what is happening, who it affects, what you already know, what you can spend and what time you have. No account, no personal details.",
    to: "/ripple" as const,
    cta: "Open the Ripple Engine",
    prov: ["analysis"] as ProvKind[],
  },
  {
    n: "02",
    title: "See what it touches",
    body: "The problem is mapped to official UN target codes and drawn against the relationship graph: direct effects, indirect effects, trade-offs and unknowns.",
    to: "/planet" as const,
    cta: "See the Living Planet",
    prov: ["official", "analysis"] as ProvKind[],
  },
  {
    n: "03",
    title: "Compare real options",
    body: "Interventions are costed and sized from the inputs you supply. Every figure shows its formula, so an assumption can be challenged or replaced.",
    to: "/passports" as const,
    cta: "Browse Solution Passports",
    prov: ["calculated"] as ProvKind[],
  },
  {
    n: "04",
    title: "Prove what changed",
    body: "Measure, report, review. A milestone is only marked verified when dated evidence passes the checklist — and only then does a leaf turn gold on the tree.",
    to: "/ledger" as const,
    cta: "Open the Impact Ledger",
    prov: ["reported", "verified"] as ProvKind[],
  },
];

const PRINCIPLES = [
  [
    "Official is official",
    "Goal titles, descriptions, the 169 targets and indicator entries are shown verbatim from the UN Statistics Division. They are never paraphrased into marketing.",
  ],
  [
    "Analysis is labelled",
    "The relationship graph, root-cause lists and pilot guidance are EARTH//OS judgement. They carry an analysis label and are open to challenge.",
  ],
  [
    "Numbers have formulas",
    "Cost and impact figures are calculated from inputs the user provides. When an input is missing the platform says so instead of filling the gap.",
  ],
  [
    "Claims are not proof",
    "Reported measurements, evidence under review and verified milestones are three different states, and the interface never blurs them.",
  ],
];

function DiscoverPage() {
  const ref = useReveal<HTMLDivElement>({ stagger: 0.05 });
  const goalsWithData = GOALS.filter((g) => g.datasets.length > 0).length;
  const indicatorsWithData = GOALS.reduce((n, g) => n + g.datasets.length, 0);
  const tradeOffs = LINKS.filter((l) => l.kind === "trade-off").length;
  const water = getGoal(6)!;

  return (
    <>
      <PageIntro
        index="01"
        eyebrow="Discover"
        title={
          <>
            Nothing stands <em className="text-sprout">alone.</em>
          </>
        }
        lede="A water leak is not only a water problem. It is a health problem, a learning problem, an infrastructure problem and a budget problem — and the fixes interact. EARTH//OS exists to make that visible before anyone spends money."
      >
        <div className="flex flex-wrap items-center gap-3">
          <Prov kind="official" />
          <Prov kind="analysis" />
          <span className="text-xs text-lichen">
            Every claim on this page is labelled with where it comes from.
          </span>
        </div>
      </PageIntro>

      <div ref={ref}>
        <section
          aria-labelledby="system-h"
          className="mx-auto max-w-[1400px] px-5 py-16 md:px-10 md:py-20"
        >
          <div className="grid gap-10 md:grid-cols-12">
            <div className="md:col-span-4" data-reveal>
              <p className="eyebrow">The premise</p>
              <h2
                id="system-h"
                className="mt-3 font-display text-4xl leading-[1.02] text-bone md:text-5xl"
              >
                One system, <em className="text-sprout">not</em> seventeen silos.
              </h2>
            </div>
            <div className="md:col-span-8" data-reveal>
              <p className="max-w-2xl text-lg leading-relaxed text-bone/90">
                The 2030 Agenda is a set of 17 goals, {TOTAL_TARGETS} targets and a global indicator
                framework. Read as a list, it is easy to treat each goal as somebody else's
                department. Read as a system, the same agenda explains why a school fixing a leaking
                cistern is also working on health, attendance, public infrastructure and responsible
                consumption.
              </p>
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-lichen">
                The links below are the ones EARTH//OS records between goals, including the
                uncomfortable ones. {tradeOffs} of the {LINKS.length} recorded relationships are
                trade-offs: progress in one area that can cost another.
              </p>
              <dl className="mt-8 grid grid-cols-2 gap-px border border-hairline bg-hairline sm:grid-cols-4">
                {[
                  ["Goals", GOALS.length],
                  ["Official targets", TOTAL_TARGETS],
                  ["Indicator entries", TOTAL_INDICATORS],
                  ["Recorded links", LINKS.length],
                ].map(([k, v]) => (
                  <div key={k} className="bg-void p-4">
                    <dt className="eyebrow">{k}</dt>
                    <dd className="mt-1 font-display text-4xl text-bone">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        <section aria-labelledby="explorer-h" className="border-y border-hairline bg-forest/40">
          <div className="mx-auto max-w-[1400px] px-5 py-16 md:px-10 md:py-20">
            <div className="mb-10 grid gap-6 md:grid-cols-12" data-reveal>
              <div className="md:col-span-5">
                <p className="eyebrow">Interaction explorer</p>
                <h2
                  id="explorer-h"
                  className="mt-3 font-display text-4xl leading-tight text-bone md:text-5xl"
                >
                  Where goals meet.
                </h2>
              </div>
              <div className="md:col-span-7">
                <p className="max-w-2xl text-sm leading-relaxed text-lichen">
                  Select any goal to read the relationships recorded for it: what it reinforces,
                  where it conflicts, and where the outcome depends on design. Each related goal
                  links to its official targets and the live indicator series kept for it.
                </p>
              </div>
            </div>
            <div data-reveal data-guide="interaction-explorer">
              <InteractionExplorer initial={6} />
            </div>
          </div>
        </section>

        <section
          aria-labelledby="walk-h"
          className="mx-auto max-w-[1400px] px-5 py-16 md:px-10 md:py-20"
        >
          <div className="grid gap-10 md:grid-cols-12">
            <div className="md:col-span-4" data-reveal>
              <p className="eyebrow">A worked walk</p>
              <h2
                id="walk-h"
                className="mt-3 font-display text-4xl leading-tight text-bone md:text-5xl"
              >
                Start with water.
              </h2>
              <p className="mt-5 text-sm leading-relaxed text-lichen">
                Water is the pilot's first category, and the clearest illustration of the idea.
                These are the direct relationships the EARTH//OS graph records around SDG{" "}
                <span className="text-bone">
                  {pad(water.code)} — {water.short}
                </span>
                .
              </p>
              <Link
                to="/ripple"
                search={{ category: "water" }}
                className="mt-6 inline-flex rounded-sm bg-sprout px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-void hover:bg-bone"
              >
                Analyse a water problem
              </Link>
            </div>
            <ol className="md:col-span-8" data-reveal>
              <li className="relative border-l border-sprout/50 pb-6 pl-6">
                <span
                  aria-hidden
                  className="absolute -left-[5px] top-1.5 size-2.5 rounded-full border border-sprout bg-void"
                />
                <GoalMark goal={6} withName className="text-sm" />
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-bone/90">
                  The problem itself: water lost before it is used is water that never reaches a
                  tap, a toilet or a garden.
                </p>
              </li>
              {[
                {
                  goal: 3,
                  note: "Safe water, sanitation and hygiene prevent disease — an interrupted supply undermines both.",
                },
                {
                  goal: 9,
                  note: "Water systems are infrastructure. A recurring leak is an infrastructure maintenance failure, not bad luck.",
                },
                {
                  goal: 11,
                  note: "Cities depend on reliable water and sanitation services; schools are part of that service network.",
                },
                {
                  goal: 14,
                  note: "Treating and using water efficiently reduces what has to be discharged into waterways.",
                },
                {
                  goal: 15,
                  note: "Freshwater ecosystems depend on water-use efficiency, so the same saving protects habitats.",
                },
              ].map((hop) => {
                const g = getGoal(hop.goal)!;
                return (
                  <li
                    key={hop.goal}
                    className="relative border-l border-hairline pb-6 pl-6 last:pb-0"
                  >
                    <span
                      aria-hidden
                      className="absolute -left-[4px] top-2 size-2 rounded-full"
                      style={{ background: g.color }}
                    />
                    <div className="flex flex-wrap items-center gap-3">
                      <Link
                        to="/sdgs/$goal"
                        params={{ goal: String(hop.goal) }}
                        className="hover:opacity-80"
                      >
                        <GoalMark goal={hop.goal} withName className="text-sm" />
                      </Link>
                      <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-lichen">
                        recorded relationship
                      </span>
                    </div>
                    <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-lichen">
                      {hop.note}
                    </p>
                  </li>
                );
              })}
              <li className="mt-6 border-t border-hairline pt-4 text-xs leading-relaxed text-lichen">
                <Prov kind="analysis" className="mr-2 align-middle" />
                Relationship notes are EARTH//OS editorial judgement, not UN findings. The
                underlying idea of classifying interactions comes from the International Council for
                Science's 2017 guide, listed in the{" "}
                <Link to="/about" hash="sources" className="text-sprout underline">
                  source register
                </Link>
                .
              </li>
            </ol>
          </div>
        </section>

        <section aria-labelledby="steps-h" className="border-y border-hairline">
          <div className="mx-auto max-w-[1400px] px-5 py-16 md:px-10 md:py-20">
            <div className="grid gap-6 md:grid-cols-12" data-reveal>
              <div className="md:col-span-5">
                <p className="eyebrow">The workflow</p>
                <h2
                  id="steps-h"
                  className="mt-3 font-display text-4xl leading-tight text-bone md:text-5xl"
                >
                  From a problem <em className="text-sprout">to proof.</em>
                </h2>
              </div>
              <p className="max-w-2xl text-sm leading-relaxed text-lichen md:col-span-7">
                Four working stages, each with its own artifact. Nothing skips ahead: a project
                cannot claim an outcome that has not been measured, and a measurement is not
                verified just because it was typed into a form.
              </p>
            </div>
            <ol className="mt-10 grid gap-px border border-hairline bg-hairline md:grid-cols-2 xl:grid-cols-4">
              {STEPS.map((s) => (
                <li key={s.n} className="flex flex-col bg-void p-6" data-reveal>
                  <span className="font-display text-5xl leading-none text-bone/25">{s.n}</span>
                  <h3 className="mt-5 font-display text-2xl leading-tight text-bone">{s.title}</h3>
                  <p className="mt-3 flex-1 text-sm leading-relaxed text-lichen">{s.body}</p>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {s.prov.map((p) => (
                      <Prov key={p} kind={p} />
                    ))}
                  </div>
                  <Link
                    to={s.to}
                    className="link-underline mt-5 w-fit font-mono text-[10px] uppercase tracking-[0.14em] text-sprout hover:text-bone"
                  >
                    {s.cta} →
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section
          aria-labelledby="pilot-h"
          className="mx-auto max-w-[1400px] px-5 py-16 md:px-10 md:py-20"
        >
          <div className="grid gap-6 md:grid-cols-12" data-reveal>
            <div className="md:col-span-5">
              <p className="eyebrow">The pilot</p>
              <h2
                id="pilot-h"
                className="mt-3 font-display text-4xl leading-tight text-bone md:text-5xl"
              >
                School resource intelligence.
              </h2>
            </div>
            <div className="md:col-span-7">
              <p className="max-w-2xl text-sm leading-relaxed text-lichen">
                Global architecture, local starting point. The pilot covers five resource problems a
                school can actually measure, with root causes, official target mappings, costed
                interventions and baseline methods already modelled. Everything else in the platform
                grows from this workflow.
              </p>
            </div>
          </div>

          <ul
            className="mt-10 grid gap-px border border-hairline bg-hairline md:grid-cols-2 xl:grid-cols-3"
            data-reveal
          >
            {CATEGORIES.map((c) => (
              <li key={c.id} className="flex flex-col bg-void p-6">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="font-display text-2xl leading-tight text-bone">{c.name}</h3>
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-lichen">
                    {c.interventions.length} options
                  </span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-lichen">“{c.prompt}”</p>
                <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-hairline pt-4 text-xs">
                  <div>
                    <dt className="eyebrow">Causes mapped</dt>
                    <dd className="mt-1 font-mono text-bone">{c.causes.length}</dd>
                  </div>
                  <div>
                    <dt className="eyebrow">Targets cited</dt>
                    <dd className="mt-1 font-mono text-bone">{c.targets.length}</dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="eyebrow">Baseline method</dt>
                    <dd className="mt-1 text-lichen">
                      {c.baselineMetric.name} · {c.baselineMetric.unit}
                    </dd>
                  </div>
                </dl>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {c.targets.slice(0, 4).map((t) => (
                    <span
                      key={t.code}
                      className="rounded-sm border border-hairline px-1.5 py-0.5 font-mono text-[10px] text-lichen"
                    >
                      {t.code}
                    </span>
                  ))}
                </div>
                <Link
                  to="/ripple"
                  search={{ category: c.id }}
                  className="link-underline mt-5 w-fit font-mono text-[10px] uppercase tracking-[0.14em] text-sprout hover:text-bone"
                >
                  Analyse this →
                </Link>
              </li>
            ))}
            <li className="flex flex-col justify-between bg-forest/50 p-6">
              <div>
                <p className="eyebrow">Data coverage</p>
                <p className="mt-3 font-display text-3xl leading-tight text-bone">
                  {goalsWithData} of {GOALS.length} goals have a live indicator series.
                </p>
                <p className="mt-3 text-sm leading-relaxed text-lichen">
                  {indicatorsWithData} World Bank series are wired to goal pages and the Earth
                  Atlas, each with its year and source. The remaining goals point to the official UN
                  indicator portal rather than inventing a substitute.
                </p>
              </div>
              <Link
                to="/atlas"
                className="link-underline mt-6 w-fit font-mono text-[10px] uppercase tracking-[0.14em] text-sprout hover:text-bone"
              >
                Explore the Earth Atlas →
              </Link>
            </li>
          </ul>
        </section>

        <section aria-labelledby="prov-h" className="border-t border-hairline">
          <div className="mx-auto max-w-[1400px] px-5 py-16 md:px-10 md:py-20">
            <div className="grid gap-10 md:grid-cols-12">
              <div className="md:col-span-4" data-reveal>
                <p className="eyebrow">Reading a claim</p>
                <h2
                  id="prov-h"
                  className="mt-3 font-display text-4xl leading-tight text-bone md:text-5xl"
                >
                  Four rules, one vocabulary.
                </h2>
                <p className="mt-5 text-sm leading-relaxed text-lichen">
                  Every block of information on EARTH//OS carries one of eight labels. The labels
                  are colour-coded and appear in the footer of every page, so a reader can always
                  tell what they are looking at.
                </p>
                <Link
                  to="/about"
                  className="link-underline mt-6 inline-block font-mono text-[10px] uppercase tracking-[0.14em] text-sprout hover:text-bone"
                >
                  Read the methodology →
                </Link>
              </div>
              <div className="md:col-span-8">
                <ul
                  className="grid gap-px border border-hairline bg-hairline sm:grid-cols-2"
                  data-reveal
                >
                  {(Object.keys(PROV) as ProvKind[]).map((k) => (
                    <li key={k} className="bg-void p-4">
                      <Prov kind={k} />
                      <p className="mt-2 text-sm leading-relaxed text-lichen">{PROV[k].meaning}</p>
                    </li>
                  ))}
                </ul>
                <ol className="mt-10 space-y-5" data-reveal>
                  {PRINCIPLES.map(([title, body], i) => (
                    <li
                      key={title}
                      className="grid grid-cols-[2rem_1fr] gap-4 border-t border-hairline pt-4"
                    >
                      <span className="font-mono text-[11px] text-sprout">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span>
                        <span className="block text-bone">{title}</span>
                        <span className="mt-1 block text-sm leading-relaxed text-lichen">
                          {body}
                        </span>
                      </span>
                    </li>
                  ))}
                  <li className="border-t border-hairline pt-4 text-xs leading-relaxed text-lichen">
                    {SOURCES.length} sources are recorded, each with its organisation, access date,
                    use and limitations. Sources marked as reference are not queried live; they
                    inform guidance and must not be read as measured local data.
                  </li>
                </ol>
              </div>
            </div>
          </div>
        </section>

        <section className="border-t border-hairline bg-forest/40">
          <div
            className="mx-auto grid max-w-[1400px] gap-6 px-5 py-14 md:grid-cols-12 md:px-10"
            data-reveal
          >
            <h2 className="font-display text-3xl leading-tight text-bone md:col-span-5 md:text-4xl">
              Start where you are, with what you can measure.
            </h2>
            <div className="flex flex-wrap gap-3 md:col-span-7 md:justify-end">
              <Link
                to="/ripple"
                className="rounded-sm bg-sprout px-5 py-3 font-mono text-[11px] uppercase tracking-[0.14em] text-void hover:bg-bone"
              >
                Analyse a challenge
              </Link>
              <Link
                to="/sdgs"
                className="rounded-sm border border-hairline px-5 py-3 font-mono text-[11px] uppercase tracking-[0.14em] text-bone hover:border-sprout/60 hover:text-sprout"
              >
                Explore the SDGs
              </Link>
              <Link
                to="/planet"
                className="rounded-sm border border-hairline px-5 py-3 font-mono text-[11px] uppercase tracking-[0.14em] text-bone hover:border-sprout/60 hover:text-sprout"
              >
                Living Planet
              </Link>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
