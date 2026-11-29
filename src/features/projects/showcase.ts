import {
  DEFAULT_SCENARIO,
  getCategory,
  sampleValues,
  type Category,
  type Scenario,
} from "@/features/ripple-engine/pilot";
import { buildPassport } from "@/features/ripple-engine/passport";
import type { Passport, Project, TargetRef } from "@/features/store/types";

/**
 * Five ILLUSTRATIVE demonstration projects — one per pilot category.
 *
 * They are generated through the real Solution Passport builder from hypothetical sample inputs,
 * so every cost, quantity and outcome is labelled as a sample wherever it appears. They are not
 * reports of work that has happened, and the Impact Ledger shows no verified milestone for them.
 */

export type ShowcaseSpec = {
  categoryId: Category["id"];
  interventionId: string;
  title: string;
  summary: string;
  problem: string;
  place: string;
  country: string;
  countryName: string;
  currency: string;
  budget: number;
  baselineValue: number;
  targetValue: number;
  /** Indices into the category's own root-cause list. */
  causes: number[];
  createdAt: string;
  /** What the project will measure, in the project's own words. */
  impact: string;
};

export const SHOWCASE: ShowcaseSpec[] = [
  {
    categoryId: "water",
    interventionId: "leak-repair",
    title: "School Water Conservation Initiative",
    summary:
      "Illustrative plan: find and repair leaking pipes and cisterns, fit efficient fixtures, then measure weekly water use against a recorded baseline.",
    problem:
      "The school's water bill has risen while taps drip and cisterns run continuously. No one has recorded a baseline, so the loss is invisible on the bill.",
    place: "Greenfield Secondary (hypothetical)",
    country: "PRT",
    countryName: "Portugal",
    currency: "EUR",
    budget: 1200,
    baselineValue: 18400,
    targetValue: 14500,
    causes: [0, 1, 4],
    createdAt: "2026-09-02T09:00:00.000Z",
    impact: "Weekly water consumption (L/week) read from the main meter every Monday at 08:00.",
  },
  {
    categoryId: "energy",
    interventionId: "led",
    title: "Smart School Energy Initiative",
    summary:
      "Illustrative plan: replace the worst lighting with efficient fittings and simple controls, then compare monthly consumption with the utility bill.",
    problem:
      "Corridor and classroom lighting stays on outside lessons and the school has no idea which building uses the most electricity, because there is only one meter.",
    place: "Northgate Secondary (hypothetical)",
    country: "KEN",
    countryName: "Kenya",
    currency: "USD",
    budget: 4000,
    baselineValue: 9600,
    targetValue: 7200,
    causes: [0, 1, 2],
    createdAt: "2026-09-08T09:00:00.000Z",
    impact: "Monthly electricity use (kWh/month) from the utility bill, compared like for like.",
  },
  {
    categoryId: "food",
    interventionId: "plate-audit",
    title: "Zero Food Waste School Programme",
    summary:
      "Illustrative plan: weigh plate waste daily, adjust portions with the kitchen, then track the change against a two-week baseline.",
    problem:
      "Portions are identical for every year group and a large share of lunch is thrown away untouched. Waste goes into general refuse, so its weight is unknown.",
    place: "Central High cafeteria (hypothetical)",
    country: "IND",
    countryName: "India",
    currency: "USD",
    budget: 700,
    baselineValue: 38,
    targetValue: 22,
    causes: [0, 3, 4],
    createdAt: "2026-09-15T09:00:00.000Z",
    impact: "Plate waste (kg/day) weighed after lunch on the same scale, every school day.",
  },
  {
    categoryId: "plastic",
    interventionId: "refill",
    title: "Plastic-Free Campus Initiative",
    summary:
      "Illustrative plan: install and maintain drinking-water refill points, stop selling bottled water, and count single-use items before and after.",
    problem:
      "Students buy bottled water every day, the canteen uses disposable cups and cutlery, and the one water fountain is out of service.",
    place: "Hillcrest Primary (hypothetical)",
    country: "PHL",
    countryName: "Philippines",
    currency: "USD",
    budget: 1100,
    baselineValue: 420,
    targetValue: 150,
    causes: [0, 1, 3],
    createdAt: "2026-09-22T09:00:00.000Z",
    impact: "Single-use plastic items (items/day) from canteen counts and sales records.",
  },
  {
    categoryId: "waste",
    interventionId: "bins",
    title: "School Waste Segregation Programme",
    summary:
      "Illustrative plan: put matched, labelled bins where waste is produced, agree a separated collection, then audit contamination each term.",
    problem:
      "Recyclables and food go into the same bin, cleaners empty everything together, and pupils' separation is undone by the end of the day.",
    place: "St. Aidan's School (hypothetical)",
    country: "BRA",
    countryName: "Brazil",
    currency: "USD",
    budget: 1400,
    baselineValue: 62,
    targetValue: 25,
    causes: [0, 1, 2],
    createdAt: "2026-09-29T09:00:00.000Z",
    impact: "Recycling contamination (% by weight) from a termly bin audit.",
  },
];

const FULL_INFRA: Scenario["infra"] = [
  "water-meter",
  "electricity-submeter",
  "roof-access",
  "outdoor-space",
  "potable-supply",
];

export function showcaseProjectId(categoryId: string) {
  return `sample-project-${categoryId}`;
}
export function showcasePassportId(categoryId: string) {
  return `sample-passport-${categoryId}`;
}

export function makeShowcase(): { passports: Passport[]; projects: Project[] } {
  const passports: Passport[] = [];
  const projects: Project[] = [];

  for (const spec of SHOWCASE) {
    const category = getCategory(spec.categoryId);
    if (!category) continue;
    const intervention = category.interventions.find((i) => i.id === spec.interventionId);
    if (!intervention) continue;

    const scenario: Scenario = {
      ...DEFAULT_SCENARIO,
      budget: spec.budget,
      currency: spec.currency,
      months: 6,
      beneficiaries: 700,
      infra: FULL_INFRA,
    };
    const targets: TargetRef[] = category.targets.map((t) => ({ ...t, origin: "pilot" as const }));
    const passportId = showcasePassportId(spec.categoryId);

    const passport = buildPassport({
      id: passportId,
      now: spec.createdAt,
      category,
      intervention,
      values: sampleValues(intervention),
      scenario,
      problem: spec.problem,
      title: spec.title,
      location: { country: spec.country, countryName: spec.countryName, place: spec.place },
      causes: spec.causes.map((i) => category.causes[i]).filter((c): c is string => !!c),
      targets,
      baselineValue: spec.baselineValue,
      sample: true,
    });
    passports.push(passport);

    // Milestone dates come from the passport's own stages, so the plan and the project agree.
    let week = 0;
    const start = new Date(spec.createdAt);
    const milestones = passport.stages.map((stage, index) => {
      week += stage.weeks;
      const due = new Date(start.getTime() + week * 7 * 864e5).toISOString().slice(0, 10);
      return {
        id: `m${index + 1}`,
        title: stage.name,
        description: stage.description,
        due,
      };
    });

    const goals = [...new Set(targets.map((t) => Number(t.code.split(".")[0])))].filter((n) =>
      Number.isFinite(n),
    );

    projects.push({
      id: showcaseProjectId(spec.categoryId),
      createdAt: spec.createdAt,
      sample: true,
      passportId,
      title: spec.title,
      summary: spec.summary,
      categoryId: spec.categoryId,
      goals,
      location: { country: spec.country, countryName: spec.countryName, place: spec.place },
      status: "planned",
      currency: spec.currency,
      budgetPlanned: spec.budget,
      spend: [],
      participants: [
        { id: "pa1", role: "Project lead", alias: "Staff lead (role only)" },
        { id: "pa2", role: "Measurement team", alias: "Student team (no names published)" },
        { id: "pa3", role: "Facilities", alias: "Caretaker" },
      ],
      baseline: {
        metric: category.baselineMetric.name,
        unit: category.baselineMetric.unit,
        value: spec.baselineValue,
        date: spec.createdAt.slice(0, 10),
        method: category.baselineMetric.method,
      },
      target: { value: spec.targetValue, date: "2027-06-30" },
      milestones,
      measurements: [],
      evidence: [],
      reviews: [],
      lessons: [],
      history: [
        {
          at: spec.createdAt,
          text: "Illustrative demonstration project created from a sample Solution Passport. Not implemented, and no result has been measured.",
        },
      ],
    });
  }

  return { passports, projects };
}

/** Short, honest summary of what each showcase project proposes, for the Projects cards. */
export function showcaseOutcome(spec: ShowcaseSpec, passport: Passport | undefined) {
  const first =
    passport?.expectedOutcomes.find((o) => o.value !== null) ?? passport?.expectedOutcomes[0];
  return {
    impact: spec.impact,
    outcome: first
      ? { label: first.label, value: first.value, unit: first.unit, nature: first.nature }
      : null,
    interventions: passport
      ? [passport.intervention.name, ...passport.stages.map((s) => s.name)]
      : [],
    budget: passport?.budget ?? null,
  };
}
