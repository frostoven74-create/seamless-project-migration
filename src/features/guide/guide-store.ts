import { useSyncExternalStore } from "react";
import { GUIDE_STEPS } from "./tour";

/**
 * Where the guided tour is, kept outside React so it survives the route changes the tour itself
 * makes. It is persisted in sessionStorage: a reload in the middle of a presentation resumes on
 * the same step instead of dropping the presenter back to the start.
 */
export type GuideState = {
  active: boolean;
  index: number;
  presentation: boolean;
};

const KEY = "earthos.guide.v1";
const EMPTY: GuideState = { active: false, index: 0, presentation: false };
const LAST = GUIDE_STEPS.length - 1;

let state: GuideState = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function read() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.sessionStorage.getItem(KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Partial<GuideState>;
    state = {
      active: parsed.active === true,
      index:
        typeof parsed.index === "number"
          ? Math.max(0, Math.min(LAST, Math.trunc(parsed.index)))
          : 0,
      presentation: parsed.presentation === true,
    };
  } catch {
    /* storage unavailable: start closed */
  }
}

function persist() {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage unavailable: keep in memory */
  }
}

function set(next: GuideState) {
  state = next;
  persist();
  for (const l of listeners) l();
}

export function getGuideState() {
  read();
  return state;
}

export function useGuide() {
  return useSyncExternalStore(
    (l) => {
      read();
      listeners.add(l);
      return () => listeners.delete(l);
    },
    getGuideState,
    () => EMPTY,
  );
}

export function startGuide(index = 0) {
  set({ ...getGuideState(), active: true, index: Math.max(0, Math.min(LAST, index)) });
}

export function goToStep(index: number) {
  set({ ...getGuideState(), active: true, index: Math.max(0, Math.min(LAST, index)) });
}

export function nextStep() {
  const s = getGuideState();
  goToStep(Math.min(LAST, s.index + 1));
}

export function previousStep() {
  goToStep(Math.max(0, getGuideState().index - 1));
}

export function restartGuide() {
  goToStep(0);
}

export function exitGuide() {
  set({ ...getGuideState(), active: false });
}

export function setPresentation(on: boolean) {
  set({ ...getGuideState(), presentation: on });
}

export const GUIDE_LAST_INDEX = LAST;
