import { describe, expect, it } from "vitest";
import { PRESETS } from "@/features/ripple-engine/presets";
import { getCategory } from "@/features/ripple-engine/pilot";
import { GUIDE_STEPS } from "@/features/guide/tour";
import { SHOWCASE } from "@/features/projects/showcase";

/**
 * The audition depends on a fixed, complete set of demonstration scenarios and a tour that points
 * at real routes. These checks fail loudly if a scenario drifts away from the pilot data it uses.
 */
describe("Demonstration scenarios", () => {
  it("provides exactly fifteen scenarios in the required categories", () => {
    expect(PRESETS).toHaveLength(15);
    const counts = PRESETS.reduce<Record<string, number>>((acc, p) => {
      acc[p.categoryId] = (acc[p.categoryId] ?? 0) + 1;
      return acc;
    }, {});
    expect(counts).toEqual({ water: 4, energy: 3, food: 3, plastic: 3, waste: 2 });
  });

  it("uses unique ids and real pilot categories, causes and interventions", () => {
    expect(new Set(PRESETS.map((p) => p.id)).size).toBe(PRESETS.length);
    for (const preset of PRESETS) {
      const category = getCategory(preset.categoryId);
      expect(category, preset.id).toBeDefined();
      expect(
        category!.interventions.some((i) => i.id === preset.interventionId),
        `${preset.id} → ${preset.interventionId}`,
      ).toBe(true);
      for (const index of preset.causes) {
        expect(category!.causes[index], `${preset.id} cause ${index}`).toBeTypeOf("string");
      }
      expect(preset.problem.length).toBeGreaterThan(80);
    }
  });
});

describe("Guided tour", () => {
  it("has eight sections that open real routes and ends on the closing card", () => {
    expect(GUIDE_STEPS).toHaveLength(8);
    expect(GUIDE_STEPS.at(-1)?.id).toBe("closing");
    for (const step of GUIDE_STEPS.slice(0, -1)) {
      expect(step.href.startsWith("/")).toBe(true);
      expect(step.say.length).toBeGreaterThan(0);
    }
    expect(GUIDE_STEPS.every((s, i, all) => all.findIndex((x) => x.id === s.id) === i)).toBe(true);
  });
});

describe("Illustrative projects", () => {
  it("has one for each of the five pilot categories", () => {
    expect(SHOWCASE).toHaveLength(5);
    expect(new Set(SHOWCASE.map((s) => s.categoryId)).size).toBe(5);
    for (const spec of SHOWCASE) {
      const category = getCategory(spec.categoryId)!;
      expect(category.interventions.some((i) => i.id === spec.interventionId)).toBe(true);
      expect(spec.impact.length).toBeGreaterThan(20);
    }
  });
});
