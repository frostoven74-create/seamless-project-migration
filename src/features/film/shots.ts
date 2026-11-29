/**
 * The film's entire edit, as data.
 *
 * The forty-five second structure follows the product's own argument, one scene per claim:
 *   one planet → 17 goals → the Living Tree → the Ripple Engine → passport and atlas → EARTH//OS.
 *
 * Both the real-time renderer (FilmStage) and any future offline renderer read this file, so
 * timing, camera moves and copy can never drift apart between the two.
 *
 * Copy discipline: the film states no figures, dates or percentages. Everything numeric that
 * appears on screen is either a real SDG number or a real count from the data layer.
 */

export const FILM_DURATION = 45;

export type Keyframe = {
  t: number;
  pos: [number, number, number];
  look: [number, number, number];
  fov: number;
};

/** Six camera moves, one per scene, blended with smoothstep between adjacent keys. */
export const CAMERA: Keyframe[] = [
  { t: 0, pos: [0, 0.9, 16], look: [0, 0, 0], fov: 30 },
  { t: 2.4, pos: [0, 0.78, 13.2], look: [0, 0, 0], fov: 30 },
  { t: 4.4, pos: [0.12, 0.5, 6.2], look: [0, 0, 0], fov: 32 },
  { t: 5.6, pos: [0.2, 0.34, 4.3], look: [0, 0.02, 0], fov: 34 },
  { t: 8.4, pos: [0.72, 0.18, 3.3], look: [0, 0.06, 0], fov: 36 },
  { t: 11.2, pos: [1.35, 0.5, 3.7], look: [0, 0.02, 0], fov: 35 },
  { t: 20, pos: [1.1, 0.88, 5.5], look: [0, 0.05, 0], fov: 34 },
  { t: 24.2, pos: [0.18, 1.14, 6.5], look: [0, 0.1, 0], fov: 32 },
  { t: 29, pos: [-0.62, 0.88, 5.9], look: [0, 0.1, 0], fov: 33 },
  { t: 35, pos: [0.42, 0.52, 5.0], look: [0, 0.16, 0], fov: 34 },
  { t: 37, pos: [0, 0.34, 7.6], look: [0, 0.2, 0], fov: 30 },
  { t: 45, pos: [0, 0.24, 6.8], look: [0, 0.26, 0], fov: 29 },
];

export type Shot = {
  id: string;
  n: string;
  chapter: string;
  start: number;
  end: number;
  lines: string[];
  /** A word inside `lines` to render in the accent colour. */
  accent?: string;
  sub?: string;
};

export const SHOTS: Shot[] = [
  {
    id: "planet",
    n: "01",
    chapter: "One planet",
    start: 0,
    end: 5,
    lines: ["ONE PLANET."],
    accent: "PLANET",
    sub: "A living system, not a backdrop.",
  },
  {
    id: "goals",
    n: "02",
    chapter: "The 17 goals",
    start: 5,
    end: 12,
    lines: ["17 GOALS.", "ONE AGENDA."],
    accent: "ONE AGENDA",
    sub: "The UN Sustainable Development Goals name what has to change — from poverty to oceans.",
  },
  {
    id: "tree",
    n: "03",
    chapter: "The Living Tree",
    start: 12,
    end: 20,
    lines: ["ONE LIVING", "TREE."],
    accent: "LIVING",
    sub: "Goals on the branches. Official targets on the buds. Verified milestones on the leaves.",
  },
  {
    id: "ripple",
    n: "04",
    chapter: "The Ripple Engine",
    start: 20,
    end: 29,
    lines: ["A PROBLEM", "RIPPLES."],
    accent: "RIPPLES",
    sub: "Give EARTH//OS a real problem. It maps the causes, the goals it touches and the options that could help.",
  },
  {
    id: "plan",
    n: "05",
    chapter: "Passport and Atlas",
    start: 29,
    end: 37,
    lines: ["ANALYSIS", "BECOMES A PLAN."],
    accent: "PLAN",
    sub: "A Solution Passport to implement. An Earth Atlas of real country data, with sources and years.",
  },
  {
    id: "reveal",
    n: "06",
    chapter: "EARTH//OS",
    start: 37,
    end: 45,
    lines: ["FROM PROBLEMS", "TO POSSIBILITIES."],
    accent: "POSSIBILITIES",
    sub: "Explore the challenges. Understand the connections. Discover possibilities.",
  },
];

export function shotAt(t: number): Shot {
  for (let i = SHOTS.length - 1; i >= 0; i--) if (t >= SHOTS[i]!.start) return SHOTS[i]!;
  return SHOTS[0]!;
}

export function shotIndexAt(t: number): number {
  return SHOTS.indexOf(shotAt(t));
}

/** Smooth 0→1 ramp used for every visual layer. */
export function ramp(t: number, from: number, to: number): number {
  if (t <= from) return 0;
  if (t >= to) return 1;
  const x = (t - from) / (to - from);
  return x * x * (3 - 2 * x);
}

/** Smooth 0→1→0 window, used for copy that appears then leaves. */
export function window_(t: number, inAt: number, outAt: number, fade = 0.55): number {
  return ramp(t, inAt, inAt + fade) * (1 - ramp(t, outAt - fade, outAt));
}

/**
 * Scene-level visual drivers, all derived from one clock value. Keeping them here (rather than
 * scattered through components) is what makes the film seekable, skippable and reduced-motion safe.
 */
export function filmLayers(t: number) {
  return {
    clouds: 1 - 0.78 * ramp(t, 9, 20) + 0.3 * ramp(t, 36, 43),
    network: ramp(t, 4.5, 13),
    challenges: ramp(t, 12, 19) * (1 - 0.55 * ramp(t, 26, 32)),
    goals: ramp(t, 5.5, 11) * (1 - 0.35 * ramp(t, 30, 36)),
    solutions: ramp(t, 29, 35),
    nightLights: 0.25 + 0.75 * ramp(t, 3, 9),
    glow: ramp(t, 36, 44),
  };
}
