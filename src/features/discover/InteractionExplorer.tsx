import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { GOALS, getGoal, pad, relatedGoals, type Relation } from "@/features/sdg/sdgs";
import { Prov } from "@/components/site/Prov";

const KIND: Record<Relation, { label: string; tone: string; blurb: string }> = {
  synergy: {
    label: "Synergy",
    tone: "text-sprout",
    blurb: "Progress on one tends to help the other.",
  },
  "trade-off": {
    label: "Trade-off",
    tone: "text-gold",
    blurb: "Progress on one can work against the other.",
  },
  mixed: { label: "Mixed", tone: "text-biolume", blurb: "Depends on how the change is designed." },
};

/**
 * Explorer for the curated EARTH//OS relationship graph. Every note shown comes from LINKS;
 * nothing is generated here, and the panel states clearly that the graph is our analysis.
 */
export function InteractionExplorer({ initial = 6 }: { initial?: number }) {
  const [code, setCode] = useState(initial);
  const goal = getGoal(code)!;
  const relations = relatedGoals(code);
  const grouped = (["synergy", "trade-off", "mixed"] as Relation[])
    .map((kind) => ({ kind, items: relations.filter((r) => r.kind === kind) }))
    .filter((g) => g.items.length > 0);

  return (
    <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
      <div className="lg:col-span-4">
        <p className="eyebrow mb-3">Choose a goal</p>
        <ul className="grid grid-cols-2 gap-px border border-hairline bg-hairline sm:grid-cols-3 lg:grid-cols-1">
          {GOALS.map((g) => {
            const active = g.code === code;
            return (
              <li key={g.code}>
                <button
                  type="button"
                  aria-pressed={active}
                  data-goal={g.code}
                  onClick={() => setCode(g.code)}
                  className={`flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors ${
                    active
                      ? "bg-moss text-bone"
                      : "bg-void text-lichen hover:bg-forest hover:text-bone"
                  }`}
                >
                  <span
                    aria-hidden
                    className="size-2 shrink-0 rounded-[1px]"
                    style={{ background: g.color }}
                  />
                  <span className="font-mono text-[11px] text-sprout">{pad(g.code)}</span>
                  <span className="min-w-0 truncate text-xs">{g.short}</span>
                  <span className="ml-auto shrink-0 font-mono text-[10px] text-lichen">
                    {relatedGoals(g.code).length}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <p className="mt-3 text-xs leading-relaxed text-lichen">
          The number on the right is how many cross-goal relationships are recorded for that goal in
          the EARTH//OS graph.
        </p>
      </div>

      <div className="lg:col-span-8" aria-live="polite">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-hairline pb-5">
          <div>
            <p className="eyebrow">
              SDG {pad(goal.code)} · {relations.length} recorded relationships
            </p>
            <h3 className="mt-2 font-display text-4xl leading-tight text-bone md:text-5xl">
              {goal.short}
            </h3>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-lichen">{goal.title}</p>
          </div>
          <Link
            to="/sdgs/$goal"
            params={{ goal: String(goal.code) }}
            className="link-underline shrink-0 font-mono text-[10px] uppercase tracking-[0.14em] text-sprout hover:text-bone"
          >
            Open all {goal.targets.length} targets →
          </Link>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <Prov kind="analysis" />
          <span className="text-xs text-lichen">
            Links and notes are EARTH//OS editorial judgement, informed by the ICSU interaction
            framework.
          </span>
        </div>

        <div className="mt-8 space-y-8">
          {grouped.map(({ kind, items }) => (
            <section key={kind} aria-labelledby={`rel-${kind}`}>
              <div className="flex flex-wrap items-baseline gap-3">
                <h4
                  id={`rel-${kind}`}
                  className={`font-mono text-[11px] uppercase tracking-[0.14em] ${KIND[kind].tone}`}
                >
                  {KIND[kind].label} · {items.length}
                </h4>
                <p className="text-xs text-lichen">{KIND[kind].blurb}</p>
              </div>
              <ul className="mt-3 divide-y divide-hairline border-y border-hairline">
                {items.map((r) => {
                  const other = getGoal(r.goal)!;
                  return (
                    <li key={r.goal}>
                      <Link
                        to="/sdgs/$goal"
                        params={{ goal: String(r.goal) }}
                        className="group flex gap-4 py-3.5"
                      >
                        <span
                          aria-hidden
                          className="mt-1.5 size-2 shrink-0 rounded-[1px]"
                          style={{ background: other.color }}
                        />
                        <span className="w-16 shrink-0 font-mono text-xs text-sprout group-hover:text-bone">
                          {pad(r.goal)}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm text-bone group-hover:text-sprout">
                            {other.short}
                          </span>
                          <span className="mt-0.5 block text-xs leading-relaxed text-lichen">
                            {r.note}
                          </span>
                        </span>
                        <span
                          aria-hidden
                          className="ml-auto shrink-0 self-center font-mono text-xs text-lichen opacity-0 transition-opacity group-hover:opacity-100"
                        >
                          →
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
