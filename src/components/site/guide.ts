import { NAV } from "./nav";

export type NavTo = (typeof NAV)[number]["to"];

export type GuideEntry = {
  id: string;
  /** Which of the nine sections this page belongs to, shown as "04 / 09". */
  step: string;
  /** One or two short sentences in the guide's own voice. */
  say: string;
  cta: { to: NavTo; label: string };
  test: (path: string) => boolean;
};

/**
 * Sprout's script. Every line describes something the page actually does — no
 * promises, no invented numbers. Tests run against a normalised pathname, most
 * specific first.
 */
export const GUIDE: GuideEntry[] = [
  {
    id: "home",
    step: "00",
    say: "Hi, I'm Sprout. EARTH//OS follows one path: a real problem → what it touches → costed options → proof. I'll point at each stop as you go.",
    cta: { to: "/discover", label: "Start with Discover" },
    test: (p) => p === "/",
  },
  {
    id: "discover",
    step: "01",
    say: "Pick any goal in the explorer and I'll show what it reinforces and where it conflicts. Trade-offs are included, not hidden.",
    cta: { to: "/planet", label: "See the Living Planet" },
    test: (p) => p === "/discover",
  },
  {
    id: "planet",
    step: "02",
    say: "Roots are problems, branches are the 17 goals, buds are official targets. Leaves only turn gold when evidence is verified — click a bud to read it.",
    cta: { to: "/sdgs", label: "Browse the 17 goals" },
    test: (p) => p === "/planet",
  },
  {
    id: "goal",
    step: "03",
    say: "This goal page holds its official targets and indicator series, plus the relationships recorded to other goals. Values keep their year and source.",
    cta: { to: "/atlas", label: "Map this goal's data" },
    test: (p) => /^\/sdgs\/[^/]+/.test(p),
  },
  {
    id: "sdgs",
    step: "03",
    say: "All 17 goals, 169 targets and the indicator entries, verbatim from the UN Statistics Division. Type a word like “water” to jump straight to a target.",
    cta: { to: "/ripple", label: "Analyse a challenge" },
    test: (p) => p === "/sdgs",
  },
  {
    id: "ripple",
    step: "04",
    say: "Describe one real problem — no account needed. You get causes to check, the goals it touches, and costed options whose formulas are on screen.",
    cta: { to: "/passports", label: "See the passports" },
    test: (p) => p === "/ripple",
  },
  {
    id: "passports",
    step: "05",
    say: "A passport is a plan you can print and hand over: targets, budget, stages, risks and the evidence you will collect. Generated ones start in the Ripple Engine.",
    cta: { to: "/ledger", label: "Then track the proof" },
    test: (p) => p.startsWith("/passports"),
  },
  {
    id: "ledger",
    step: "06",
    say: "Reported, under review, verified — three different states that never blur. Only a verified milestone turns a leaf gold, and the reviewer must be someone else.",
    cta: { to: "/projects", label: "Manage projects" },
    test: (p) => p === "/ledger",
  },
  {
    id: "atlas",
    step: "07",
    say: "Choose a goal, then a country: value, year and source every time. Projects sit at their country's centre, never a school's address.",
    cta: { to: "/projects", label: "Add your project" },
    test: (p) => p === "/atlas",
  },
  {
    id: "projects",
    step: "08",
    say: "Register a project around one thing you can measure. Baselines, milestones and evidence all live on the project page — nothing is marked verified here.",
    cta: { to: "/ledger", label: "Open the ledger" },
    test: (p) => p.startsWith("/projects"),
  },
  {
    id: "about",
    step: "09",
    say: "This is where the honesty lives: the source register, the review checklist and what this build deliberately does not do. The eight labels are defined here.",
    cta: { to: "/discover", label: "Back to the beginning" },
    test: (p) => p === "/about",
  },
];

export function guideFor(pathname: string) {
  const p = pathname.replace(/\/+$/, "") || "/";
  return GUIDE.find((g) => g.test(p)) ?? GUIDE[0]!;
}
