import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { PageIntro } from "@/components/site/PageIntro";
import { Prov, PROV, type ProvKind } from "@/components/site/Prov";
import { useReveal } from "@/components/site/useReveal";
import { GOALS, LINKS, TOTAL_INDICATORS, TOTAL_TARGETS } from "@/features/sdg/sdgs";
import { SOURCES, type Source } from "@/features/sdg/sources";
import { useSourceStatus, SourceCheckCell, SourceCheckSummary } from "@/features/sdg/SourceStatus";
import { CATEGORIES } from "@/features/ripple-engine/pilot";
import { REVIEW_CHECKLIST, STATUS_COPY } from "@/features/store/rules";
import { AI_MODEL, PROMPT_VERSION } from "@/features/ai/brief";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About — method, sources and governance · EARTH//OS" },
      {
        name: "description",
        content:
          "How EARTH//OS separates official UN content, editorial analysis, AI output, deterministic estimates and verified evidence — plus the full source register, privacy approach and known limitations.",
      },
      { property: "og:title", content: "About — method, sources and governance · EARTH//OS" },
      {
        property: "og:description",
        content:
          "The methodology, source register, verification procedure, privacy position and honest limitations behind EARTH//OS.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AboutPage,
});

const PRINCIPLES = [
  {
    title: "Evidence before assertion",
    body: "Every goal title, target and indicator label comes from the UN framework. Every other claim is either calculated from stated inputs, attributed to a registered source, or labelled as our judgement.",
  },
  {
    title: "Nothing grows without review",
    body: "Creating an account, proposing an idea or submitting a number never changes a progress indicator. Only evidence that passed the review checklist can verify a milestone.",
  },
  {
    title: "Deterministic where possible",
    body: "Cost, energy, water and waste arithmetic runs in plain TypeScript functions with visible formulas. A language model is never asked to produce a savings figure.",
  },
  {
    title: "Honest about gaps",
    body: "If a required input is missing, the output says which measurement is needed. If an external service is not integrated, the interface says so and links to the official source instead.",
  },
  {
    title: "Minimal data, maximum care",
    body: "The platform is built for schools and students. It asks for roles and aliases rather than names, stores work on the device, and never maps an exact site.",
  },
  {
    title: "Open to challenge",
    body: "Analysis is labelled as analysis. The relationship graph and pilot guidance are editorial positions that a teacher, researcher or reviewer is invited to dispute with better evidence.",
  },
];

const PIPELINE = [
  {
    step: "Problem definition",
    who: "User",
    what: "A described challenge, its setting, constraints, resources and budget. Stored on the device only.",
    prov: ["analysis"] as ProvKind[],
  },
  {
    step: "Root causes",
    who: "Curated pilot knowledge",
    what: "Known local causes for the five school resource categories, each paired with how it can be checked on site.",
    prov: ["analysis"] as ProvKind[],
  },
  {
    step: "SDG mapping",
    who: "Pilot knowledge + UN data",
    what: "Official target codes and descriptions, joined to the reason each target is relevant. Unknown codes are rejected.",
    prov: ["official", "analysis"] as ProvKind[],
  },
  {
    step: "Optional AI research",
    who: "Hosted language model",
    what: "Suggests causes, targets, options and the measurements needed. Validated against a strict schema, then filtered.",
    prov: ["ai"] as ProvKind[],
  },
  {
    step: "Option costing",
    who: "Deterministic functions",
    what: "Costs and resource effects from user inputs and replaceable referenced defaults, each with its formula on screen.",
    prov: ["calculated"] as ProvKind[],
  },
  {
    step: "Scenario comparison",
    who: "Deterministic functions",
    what: "Recalculation when budget, duration, scale, beneficiaries or infrastructure change. Estimates stay labelled as estimates.",
    prov: ["calculated"] as ProvKind[],
  },
  {
    step: "Progress reporting",
    who: "Project team",
    what: "Measurements, photographs, receipts and reports submitted against milestones. Recorded as reported, never as verified.",
    prov: ["reported"] as ProvKind[],
  },
  {
    step: "Verification",
    who: "Independent reviewer",
    what: "A person outside the team applies the checklist. Only then can the milestone and its leaf become verified.",
    prov: ["verified"] as ProvKind[],
  },
];

const INTEGRATION_LABEL: Record<Source["integration"], string> = {
  "live-api": "Live API",
  bundled: "Bundled snapshot",
  reference: "Reference",
  considered: "Evaluated, not integrated",
};

const LIMITS: { title: string; body: string }[] = [
  {
    title: "Storage is device-local",
    body: "Passports and projects live in this browser's local storage. There is no account, no server database and no sync between devices. Clearing site data deletes the work, so exports matter. A first visit seeds a clearly labelled hypothetical sample so the workflow can be explored.",
  },
  {
    title: "Verification is procedural, not forensic",
    body: "The platform enforces the checklist and keeps reported, under-review and verified states separate. But because records are stored on the same device and ordered by the same person, the reviewer's independence is self-declared. This is a decision aid, not an audit-grade public register.",
  },
  {
    title: "Live data covers one provider",
    body: "Country indicators come from the World Bank WDI API, and the country outlines behind the Atlas from MapLibre's demo tile service — a development basemap, not a production cartographic product. The UN SDG indicator database is linked, not queried. NASA Earthdata was evaluated and is not integrated because its layers need a tile service and account.",
  },
  {
    title: "The Atlas is country-scale",
    body: "Projects are placed at the centre of their country to avoid exposing a school's address. Nothing in the platform requests precise coordinates, and no project list is public.",
  },
  {
    title: "The pilot is deliberately narrow",
    body: `Curated causes, costed interventions and baseline methods exist for ${CATEGORIES.length} school resource categories. Other sustainability problems can still be described and analysed structurally, but they do not have a pre-modelled cost engine, and the platform says so rather than improvising one.`,
  },
  {
    title: "The relationship graph is incomplete",
    body: `EARTH//OS records ${LINKS.length} relationships between the ${GOALS.length} goals — far short of every possible pair, and weighted towards links relevant to the pilot. Absence of a recorded link is not evidence that no relationship exists.`,
  },
  {
    title: "Estimates are estimates",
    body: "Every calculated figure depends on its inputs. Referenced defaults, such as the EPA figure for a dripping tap, are starting points that must be replaced with a local measurement. The interface labels the nature of each output for exactly this reason.",
  },
  {
    title: "AI is optional and needs a hosted budget",
    body: "The research step calls a language model through the hosting platform's server-side gateway using a managed key. Nothing is sent from the browser with a key attached. If the service is unavailable, rate-limited or out of budget, the deterministic pilot analysis still runs.",
  },
];

function AboutPage() {
  const ref = useReveal<HTMLDivElement>({ stagger: 0.04 });
  const [filter, setFilter] = useState<"all" | Source["integration"]>("all");
  const live = useSourceStatus();
  const shown = SOURCES.filter((s) => filter === "all" || s.integration === filter);
  const counts = (
    ["live-api", "bundled", "reference", "considered"] as Source["integration"][]
  ).map((k) => ({
    k,
    n: SOURCES.filter((s) => s.integration === k).length,
  }));
  const apiSource = SOURCES[0]!;

  return (
    <>
      <PageIntro
        index="09"
        eyebrow="About"
        title={
          <>
            Built to be <em className="text-sprout">checked.</em>
          </>
        }
        lede="EARTH//OS is an independent sustainability intelligence platform. It is not a United Nations product, not a certification scheme and not a substitute for local measurement. This page explains exactly what it does, what it cites, what it estimates and where it stops."
      >
        <div className="flex flex-wrap items-center gap-3">
          <Prov kind="official" />
          <Prov kind="analysis" />
          <Prov kind="calculated" />
          <Prov kind="ai" />
          <Prov kind="reported" />
          <Prov kind="verified" />
        </div>
      </PageIntro>

      <div ref={ref}>
        <section
          aria-labelledby="mission-h"
          className="mx-auto max-w-[1400px] px-5 py-16 md:px-10 md:py-20"
        >
          <div className="grid gap-10 md:grid-cols-12">
            <div className="md:col-span-4" data-reveal>
              <p className="eyebrow">Mission</p>
              <h2
                id="mission-h"
                className="mt-3 font-display text-4xl leading-[1.05] text-bone md:text-5xl"
              >
                Awareness is not the bottleneck. <em className="text-sprout">Follow-through</em> is.
              </h2>
            </div>
            <div className="md:col-span-8" data-reveal>
              <p className="max-w-2xl text-lg leading-relaxed text-bone/90">
                Most sustainability information stops at the scale of the planet. Most projects
                start at the scale of a building. EARTH//OS is built for the space between: a group
                with a real problem, a limited budget and no clear way to compare options or prove
                that anything changed.
              </p>
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-lichen">
                The platform has four working artifacts — the Living Planet, the Ripple Engine, the
                Solution Passport and the Impact Ledger — and one rule that binds them:{" "}
                <span className="text-bone">no claimed result is treated as a measured one.</span>
              </p>
              <dl className="mt-8 grid grid-cols-2 gap-px border border-hairline bg-hairline sm:grid-cols-4">
                {[
                  ["SDG goals", GOALS.length],
                  ["Official targets", TOTAL_TARGETS],
                  ["Indicator entries", TOTAL_INDICATORS],
                  ["Sources registered", SOURCES.length],
                ].map(([k, v]) => (
                  <div key={k} className="bg-void p-4">
                    <dt className="eyebrow">{k}</dt>
                    <dd className="mt-1 font-display text-4xl text-bone">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          <ul
            className="mt-14 grid gap-px border border-hairline bg-hairline md:grid-cols-2 xl:grid-cols-3"
            data-reveal
          >
            {PRINCIPLES.map((p, i) => (
              <li key={p.title} className="bg-void p-6">
                <span className="font-mono text-[11px] text-sprout">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-3 font-display text-2xl leading-tight text-bone">{p.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-lichen">{p.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="method-h" className="border-y border-hairline bg-forest/40">
          <div className="mx-auto max-w-[1400px] px-5 py-16 md:px-10 md:py-20">
            <div className="grid gap-6 md:grid-cols-12" data-reveal>
              <div className="md:col-span-5">
                <p className="eyebrow">Methodology</p>
                <h2
                  id="method-h"
                  className="mt-3 font-display text-4xl leading-tight text-bone md:text-5xl"
                >
                  Who produced <em className="text-sprout">what.</em>
                </h2>
              </div>
              <p className="max-w-2xl text-sm leading-relaxed text-lichen md:col-span-7">
                Each stage of an analysis has a named author — a person, a curated dataset, a
                formula or a model. The labels below are the same ones shown on results, so a reader
                can trace any statement back to its origin.
              </p>
            </div>
            <div className="mt-10 overflow-x-auto" data-reveal>
              <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                <caption className="sr-only">
                  Stages of an EARTH//OS analysis and who produces each output
                </caption>
                <thead>
                  <tr className="border-y border-hairline">
                    {["Stage", "Produced by", "What happens", "Label"].map((h) => (
                      <th
                        key={h}
                        scope="col"
                        className="py-3 pr-4 font-mono text-[10px] font-normal uppercase tracking-[0.14em] text-lichen"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {PIPELINE.map((row) => (
                    <tr key={row.step} className="align-top">
                      <th scope="row" className="w-40 py-4 pr-4 font-sans font-normal text-bone">
                        {row.step}
                      </th>
                      <td className="w-44 py-4 pr-4 text-lichen">{row.who}</td>
                      <td className="py-4 pr-4 leading-relaxed text-bone/85">{row.what}</td>
                      <td className="w-32 py-4">
                        <span className="flex flex-wrap gap-1">
                          {row.prov.map((p) => (
                            <Prov key={p} kind={p} />
                          ))}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section
          aria-labelledby="ai-h"
          className="mx-auto max-w-[1400px] px-5 py-16 md:px-10 md:py-20"
        >
          <div className="grid gap-10 md:grid-cols-12">
            <div className="md:col-span-5" data-reveal>
              <p className="eyebrow">Artificial intelligence</p>
              <h2
                id="ai-h"
                className="mt-3 font-display text-4xl leading-tight text-bone md:text-5xl"
              >
                A specialist, <em className="text-sprout">not an oracle.</em>
              </h2>
              <dl className="mt-6 divide-y divide-hairline border-y border-hairline font-mono text-[11px]">
                <div className="flex justify-between gap-4 py-2">
                  <dt className="text-lichen">Model route</dt>
                  <dd className="text-bone">{AI_MODEL}</dd>
                </div>
                <div className="flex justify-between gap-4 py-2">
                  <dt className="text-lichen">Prompt version</dt>
                  <dd className="text-bone">{PROMPT_VERSION}</dd>
                </div>
                <div className="flex justify-between gap-4 py-2">
                  <dt className="text-lichen">Calls</dt>
                  <dd className="text-bone">server-side only</dd>
                </div>
                <div className="flex justify-between gap-4 py-2">
                  <dt className="text-lichen">Limit</dt>
                  <dd className="text-bone">6 runs / 10 minutes</dd>
                </div>
              </dl>
            </div>
            <div className="md:col-span-7" data-reveal>
              <p className="text-sm leading-relaxed text-bone/90">
                The model is used in the Ripple Engine's research step, where it plays four roles at
                once: finding plausible root causes and how to verify them, mapping the problem to
                official target codes, proposing practical interventions that respect the stated
                constraints, and naming the measurements needed before any estimate is trustworthy.
              </p>
              <div className="mt-6 grid gap-6 sm:grid-cols-2">
                <div>
                  <h3 className="eyebrow">It may</h3>
                  <ul className="mt-3 space-y-2 text-sm leading-relaxed text-lichen">
                    <li>Suggest causes, options, risks and open questions.</li>
                    <li>Select official target codes from the UN list it is given.</li>
                    <li>Cite only source identifiers from the EARTH//OS register.</li>
                    <li>Flag contradictions it notices in the user's description.</li>
                  </ul>
                </div>
                <div>
                  <h3 className="eyebrow">It may not</h3>
                  <ul className="mt-3 space-y-2 text-sm leading-relaxed text-lichen">
                    <li>Produce savings, costs or impact numbers.</li>
                    <li>Browse the web, invent studies, URLs or statistics.</li>
                    <li>Mark anything verified, or speak for the United Nations.</li>
                    <li>See a key in the browser — the call is made on the server.</li>
                  </ul>
                </div>
              </div>
              <h3 className="eyebrow mt-8">Safeguards, in order</h3>
              <ol className="mt-3 space-y-3 text-sm leading-relaxed text-lichen">
                {[
                  "Structured output: the request enforces a strict JSON schema, and the response is re-validated with a runtime schema before use.",
                  "Target filter: any code that is not in the official UN target list is removed and the removal is reported to the user.",
                  "Source filter: any citation outside the source register is dropped and counted in the visible checks.",
                  "Deterministic maths: costing and scenario outputs never come from the model, so a plausible-sounding number cannot enter a passport.",
                  "Rate limiting and error handling: per-visitor limits protect the shared budget, and each failure mode returns a plain explanation while the local analysis continues to work.",
                ].map((s, i) => (
                  <li key={i} className="grid grid-cols-[1.5rem_1fr] gap-3">
                    <span className="font-mono text-[11px] text-sprout">{i + 1}</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ol>
              <p className="mt-6 border-l border-hairline pl-4 text-xs leading-relaxed text-lichen">
                <Prov kind="ai" className="mr-2 align-middle" />
                AI output is labelled wherever it appears and is never presented as evidence.
                Because the model cannot browse, its statements about the world are suggestions to
                check — not findings.
              </p>
            </div>
          </div>
        </section>

        <section aria-labelledby="verify-h" className="border-y border-hairline">
          <div className="mx-auto max-w-[1400px] px-5 py-16 md:px-10 md:py-20">
            <div className="grid gap-10 md:grid-cols-12">
              <div className="md:col-span-5" data-reveal>
                <p className="eyebrow">Verification</p>
                <h2
                  id="verify-h"
                  className="mt-3 font-display text-4xl leading-tight text-bone md:text-5xl"
                >
                  A milestone is a <em className="text-sprout">claim</em> until it is reviewed.
                </h2>
                <p className="mt-5 text-sm leading-relaxed text-lichen">
                  Projects and evidence move through fixed states. The interface keeps the wording
                  identical everywhere, and the Living Planet reads only the verified state when it
                  decides whether a leaf turns gold.
                </p>
                <dl className="mt-6 divide-y divide-hairline border-y border-hairline">
                  {Object.entries(STATUS_COPY).map(([k, v]) => (
                    <div key={k} className="flex flex-wrap items-baseline gap-3 py-2.5">
                      <dt className="min-w-28 font-mono text-[10px] uppercase tracking-[0.12em] text-bone">
                        {v.label}
                      </dt>
                      <dd className="flex-1 text-xs leading-relaxed text-lichen">{v.meaning}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              <div className="md:col-span-7" data-reveal>
                <h3 className="eyebrow">The reviewer's checklist</h3>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-lichen">
                  Every item must hold before a verification can be recorded. The independence item
                  is the one that turns a self-report into a review.
                </p>
                <ol className="mt-5 grid gap-px border border-hairline bg-hairline">
                  {REVIEW_CHECKLIST.map((c, i) => (
                    <li key={c.key} className="flex items-start gap-4 bg-void p-4">
                      <span
                        aria-hidden
                        className="mt-1 flex size-5 shrink-0 items-center justify-center border border-sprout/40 font-mono text-[10px] text-sprout"
                      >
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span className="text-sm leading-relaxed text-bone/90">{c.label}</span>
                    </li>
                  ))}
                </ol>
                <h3 className="eyebrow mt-8">Accepted evidence</h3>
                <p className="mt-3 text-sm leading-relaxed text-lichen">
                  Measurement records, photographs, receipts, reports, inspection documents and
                  dated observations. Files are restricted to JPG, PNG, WebP, PDF, CSV or TXT and 2
                  MB, are encoded and stored in this browser only, and are never uploaded. A
                  reviewer can only verify when a supporting document is attached.
                </p>
                <p className="mt-4 border-l border-gold/40 pl-4 text-xs leading-relaxed text-lichen">
                  <Prov kind="reported" className="mr-2 align-middle" />
                  Reported results are shown with the reporter's role and the date, never merged
                  with verified results. A rejection is recorded as “not accepted” with the
                  reviewer's note, and the evidence can be resubmitted after correction.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section
          id="sources"
          aria-labelledby="sources-h"
          className="mx-auto max-w-[1400px] scroll-mt-24 px-5 py-16 md:px-10 md:py-20"
        >
          <div className="grid gap-6 md:grid-cols-12" data-reveal>
            <div className="md:col-span-5">
              <p className="eyebrow">Source register</p>
              <h2
                id="sources-h"
                className="mt-3 font-display text-4xl leading-tight text-bone md:text-5xl"
              >
                Every source, <em className="text-sprout">and its limits.</em>
              </h2>
            </div>
            <div className="md:col-span-7">
              <p className="max-w-2xl text-sm leading-relaxed text-lichen">
                Each source records what it is used for and what it cannot support. “Reference”
                sources inform guidance; they are not queried and are not local measurements.
                “Evaluated, not integrated” means exactly that — no data from that source appears in
                the product.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setFilter("all")}
                  aria-pressed={filter === "all"}
                  className="rounded-sm border border-hairline px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-lichen aria-pressed:border-sprout/60 aria-pressed:text-sprout"
                >
                  All · {SOURCES.length}
                </button>
                {counts.map(({ k, n }) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setFilter(k)}
                    aria-pressed={filter === k}
                    className="rounded-sm border border-hairline px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-lichen aria-pressed:border-sprout/60 aria-pressed:text-sprout"
                  >
                    {INTEGRATION_LABEL[k]} · {n}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-8 overflow-x-auto" data-reveal aria-live="polite">
            <table className="w-full min-w-[1000px] border-collapse text-left text-sm">
              <caption className="sr-only">
                Registered data and reference sources with use, access date and limitations
              </caption>
              <thead>
                <tr className="border-y border-hairline">
                  {["Source", "Used for", "Type", "Date", "Live check", "Limitations"].map((h) => (
                    <th
                      key={h}
                      scope="col"
                      className="py-3 pr-4 font-mono text-[10px] font-normal uppercase tracking-[0.14em] text-lichen"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {shown.map((s) => (
                  <tr key={s.id} className="align-top">
                    <th scope="row" className="max-w-64 py-4 pr-4 font-sans font-normal">
                      <a
                        href={s.url}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="link-underline text-bone hover:text-sprout"
                      >
                        {s.name}
                      </a>
                      <span className="mt-1 block text-xs text-lichen">{s.org}</span>
                      <span className="mt-1 block break-all font-mono text-[10px] text-lichen/60">
                        {s.url.replace(/^https?:\/\//, "")}
                      </span>
                    </th>
                    <td className="max-w-72 py-4 pr-4 text-xs leading-relaxed text-bone/85">
                      {s.usedFor}
                    </td>
                    <td className="w-36 py-4 pr-4 font-mono text-[10px] uppercase tracking-[0.1em] text-lichen">
                      {INTEGRATION_LABEL[s.integration]}
                    </td>
                    <td className="w-28 py-4 pr-4 font-mono text-[10px] text-lichen">
                      {s.published ? `pub. ${s.published}` : "—"}
                      <span className="mt-1 block">acc. {s.accessed}</span>
                    </td>
                    <td className="w-40 py-4 pr-4">
                      <SourceCheckCell probe={live.byId.get(s.id)} />
                    </td>
                    <td className="max-w-72 py-4 text-xs leading-relaxed text-lichen">
                      {s.limitations}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <SourceCheckSummary
            reachable={live.reachable}
            blocked={live.blocked}
            failed={live.failed}
            total={live.total}
            checkedAt={live.checkedAt}
            pending={live.status.isPending}
          />
          <p className="mt-3 text-xs text-lichen">
            Showing {shown.length} of {SOURCES.length} registered sources.
          </p>
        </section>

        <section aria-labelledby="prov-h" className="border-y border-hairline bg-forest/40">
          <div className="mx-auto max-w-[1400px] px-5 py-16 md:px-10 md:py-20">
            <div className="grid gap-8 md:grid-cols-12" data-reveal>
              <div className="md:col-span-4">
                <p className="eyebrow">Provenance</p>
                <h2
                  id="prov-h"
                  className="mt-3 font-display text-4xl leading-tight text-bone md:text-5xl"
                >
                  Eight labels. <em className="text-sprout">One meaning each.</em>
                </h2>
                <p className="mt-5 text-sm leading-relaxed text-lichen">
                  The vocabulary is deliberately small so it can be learned once. These labels
                  appear on results, passports, evidence and data tables — and are repeated in the
                  footer of every page.
                </p>
              </div>
              <ul className="grid gap-px border border-hairline bg-hairline sm:grid-cols-2 md:col-span-8">
                {(Object.keys(PROV) as ProvKind[]).map((k) => (
                  <li key={k} className="bg-void p-4">
                    <Prov kind={k} />
                    <p className="mt-2 text-sm leading-relaxed text-lichen">{PROV[k].meaning}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section
          aria-labelledby="privacy-h"
          className="mx-auto max-w-[1400px] px-5 py-16 md:px-10 md:py-20"
        >
          <div className="grid gap-10 md:grid-cols-12">
            <div className="md:col-span-4" data-reveal>
              <p className="eyebrow">Privacy and governance</p>
              <h2
                id="privacy-h"
                className="mt-3 font-display text-4xl leading-tight text-bone md:text-5xl"
              >
                Designed for a classroom.
              </h2>
            </div>
            <div className="md:col-span-8" data-reveal>
              <ul className="divide-y divide-hairline border-y border-hairline">
                {[
                  [
                    "No accounts required",
                    "There is no sign-in, no email capture and no third-party analytics script in this build. Work is tied to the browser, not to a person.",
                  ],
                  [
                    "Roles, not names",
                    "Participants are recorded as a role and an alias, such as “Year 9 eco-club” or “Caretaker”. The interface prompts for that instead of a name.",
                  ],
                  [
                    "Site names only",
                    "The location field asks for a school or site name and a country — never a street address. The Atlas places projects at their country centre.",
                  ],
                  [
                    "Files stay local",
                    "Evidence files are encoded into local storage on the device. There is no upload endpoint in this build, so a file cannot leak through the platform.",
                  ],
                  [
                    "Photographs of people",
                    "The evidence form explicitly asks users to avoid photographs showing students' faces. Images are for fixtures, meters and documents.",
                  ],
                  [
                    "No unmoderated messaging",
                    "There is no chat, comment or messaging channel. Interaction is limited to a project's own records and an evidence review.",
                  ],
                ].map(([title, body]) => (
                  <li key={title} className="grid gap-2 py-4 sm:grid-cols-[14rem_1fr] sm:gap-6">
                    <span className="text-bone">{title}</span>
                    <span className="text-sm leading-relaxed text-lichen">{body}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-5 max-w-2xl border-l border-gold/40 pl-4 text-xs leading-relaxed text-lichen">
                A hosted, multi-user deployment would need server-side authentication, row-level
                access policies, retention rules and an evidence-review role. Those are
                architectural requirements, not features of this build — see the limitations below.
              </p>
            </div>
          </div>
        </section>

        <section aria-labelledby="limits-h" className="border-t border-hairline">
          <div className="mx-auto max-w-[1400px] px-5 py-16 md:px-10 md:py-20">
            <div className="grid gap-6 md:grid-cols-12" data-reveal>
              <div className="md:col-span-5">
                <p className="eyebrow">Limitations</p>
                <h2
                  id="limits-h"
                  className="mt-3 font-display text-4xl leading-tight text-bone md:text-5xl"
                >
                  What this build <em className="text-sprout">does not</em> do.
                </h2>
              </div>
              <p className="max-w-2xl text-sm leading-relaxed text-lichen md:col-span-7">
                Stated plainly, because a platform about evidence should be candid about its own.
                None of these gaps are hidden behind interface elements that imply more than exists.
              </p>
            </div>
            <dl
              className="mt-10 grid gap-px border border-hairline bg-hairline md:grid-cols-2"
              data-reveal
            >
              {LIMITS.map((l, i) => (
                <div key={l.title} className="bg-void p-6">
                  <dt className="flex items-baseline gap-3">
                    <span className="font-mono text-[10px] text-sprout">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="font-display text-2xl leading-tight text-bone">{l.title}</span>
                  </dt>
                  <dd className="mt-2 text-sm leading-relaxed text-lichen">{l.body}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-6 text-sm leading-relaxed text-lichen">
              Where a credential or service is missing, the product degrades honestly: the AI
              research step reports why it could not run, indicator gaps link to the official
              portal, and no value is replaced by a guess.{" "}
              <Link to="/ripple" className="text-sprout underline">
                The pilot workflow
              </Link>{" "}
              remains fully usable without any external key.
            </p>
          </div>
        </section>

        <section aria-labelledby="independence-h" className="border-t border-hairline bg-forest/40">
          <div className="mx-auto grid max-w-[1400px] gap-10 px-5 py-16 md:grid-cols-12 md:px-10 md:py-20">
            <div className="md:col-span-5" data-reveal>
              <p className="eyebrow">Independence</p>
              <h2
                id="independence-h"
                className="mt-3 font-display text-4xl leading-tight text-bone md:text-5xl"
              >
                Independent, and <em className="text-sprout">saying so.</em>
              </h2>
              <p className="mt-5 text-sm leading-relaxed text-lichen">
                EARTH//OS is an independent project. It is not affiliated with, endorsed by or
                operated by the United Nations or any of the organisations in its source register.
                Those organisations are cited as sources; they have no editorial role here.
              </p>
              <p className="mt-4 text-sm leading-relaxed text-lichen">
                Any figure labelled “calculated” is an estimate from stated inputs. Any result
                labelled “reported” is a participant's claim. Only “verified” means a person applied
                the review checklist — and even then, within the limits described above.
              </p>
            </div>
            <div className="md:col-span-7" data-reveal>
              <h3 className="eyebrow">Citing this platform</h3>
              <p className="mt-3 text-sm leading-relaxed text-lichen">
                Cite the underlying source where possible, and EARTH//OS only for its own analysis.
                A suggested form:
              </p>
              <pre className="mt-4 overflow-x-auto border border-hairline bg-void p-4 font-mono text-[11px] leading-relaxed text-bone/85">
                {`EARTH//OS (2026). Relationship graph and pilot analysis.
Independent sustainability intelligence platform. Accessed ${apiSource.accessed}.

Data: ${apiSource.org} (${apiSource.published ?? "n.d."}).
${apiSource.name}. ${apiSource.url}`}
              </pre>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  to="/discover"
                  className="rounded-sm border border-hairline px-5 py-3 font-mono text-[11px] uppercase tracking-[0.14em] text-bone hover:border-sprout/60 hover:text-sprout"
                >
                  Back to Discover
                </Link>
                <Link
                  to="/ripple"
                  className="rounded-sm bg-sprout px-5 py-3 font-mono text-[11px] uppercase tracking-[0.14em] text-void hover:bg-bone"
                >
                  Analyse a challenge
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
