import { makeShowcase, showcaseProjectId } from "@/features/projects/showcase";
import type { Evidence, Measurement, Project, StoreState } from "./types";

/**
 * HYPOTHETICAL SAMPLE DATA.
 *
 * Five illustrative projects, one per pilot category, each built from a sample Solution Passport.
 * "Greenfield Secondary" and the other places do not exist: every number is invented to
 * demonstrate the workflow and is flagged `sample: true` wherever it appears. The water project
 * additionally carries a short evidence trail so the verification rules can be demonstrated.
 */
export function makeSampleState(): StoreState {
  const { passports, projects } = makeShowcase();
  const waterId = showcaseProjectId("water");
  const withEvidence = projects.map((p) => (p.id === waterId ? addWaterEvidence(p) : p));
  return { version: 1, seeded: true, passports, projects: withEvidence, aiRuns: [] };
}

function addWaterEvidence(p: Project): Project {
  const [first, second] = p.milestones;
  const measurements: Measurement[] = [
    {
      id: "me1",
      date: "2026-09-07",
      value: 18900,
      unit: "L/week",
      method: "Main meter",
      reportedBy: "Student team (role only)",
    },
    {
      id: "me2",
      date: "2026-09-14",
      value: 18400,
      unit: "L/week",
      method: "Main meter",
      reportedBy: "Student team (role only)",
    },
    {
      id: "me3",
      date: "2026-10-12",
      value: 16700,
      unit: "L/week",
      method: "Main meter",
      reportedBy: "Student team (role only)",
    },
    {
      id: "me4",
      date: "2026-10-19",
      value: 16500,
      unit: "L/week",
      method: "Main meter",
      reportedBy: "Student team (role only)",
    },
  ];

  const evidence: Evidence[] = [];
  if (first) {
    evidence.push({
      id: "e1",
      milestoneId: first.id,
      kind: "measurement_record",
      title: "Meter log, 1–14 September (sample)",
      date: "2026-09-14",
      description:
        "Daily readings with times, signed by the caretaker. Hypothetical sample document.",
      file: { name: "meter-log-sept.csv", type: "text/csv", size: 1840 },
      status: "verified",
      submittedAt: "2026-09-15T10:00:00.000Z",
      submittedBy: "Student team (role only)",
    });
  }
  if (second) {
    evidence.push({
      id: "e2",
      milestoneId: second.id,
      kind: "photograph",
      title: "Repaired fixtures, block B (sample)",
      date: "2026-10-05",
      description:
        "Before and after photographs of six repaired cisterns. Hypothetical sample document.",
      file: { name: "block-b-repairs.jpg", type: "image/jpeg", size: 412000 },
      status: "under_review",
      submittedAt: "2026-10-06T10:00:00.000Z",
      submittedBy: "Caretaker",
    });
  }

  return {
    ...p,
    spend: [
      { id: "s1", date: "2026-09-20", amount: 180, note: "Washers, cartridges and cistern valves" },
    ],
    measurements,
    evidence,
    reviews: evidence[0]
      ? [
          {
            id: "r1",
            evidenceId: evidence[0].id,
            reviewer: "Governor, finance committee (sample)",
            independent: true,
            decision: "verified",
            checklist: {
              dated: true,
              method: true,
              baseline: true,
              document: true,
              independent: true,
            },
            note: "Readings consistent and the method is repeatable. Sample review.",
            at: "2026-09-18T15:00:00.000Z",
          },
        ]
      : [],
    lessons: ["Night-time readings revealed a cistern that ran continuously."],
    history: [
      ...p.history,
      ...(first && evidence[0]
        ? [
            {
              at: "2026-09-18T15:00:00.000Z",
              text: `Milestone “${first.title}” verified from a sample evidence record.`,
            },
          ]
        : []),
      {
        at: "2026-10-06T10:00:00.000Z",
        text: "Evidence for the second milestone submitted and is awaiting review.",
      },
    ],
  };
}
