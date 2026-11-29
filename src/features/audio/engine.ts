/**
 * Optional sound, synthesised in the browser.
 *
 * There are no audio files and nothing is licensed from anyone: every tone is generated here with
 * Web Audio. Nothing starts until the visitor turns it on, which is also the browser gesture that
 * permits playback. The film keeps its own explicit sound control; this engine is the site-wide
 * ambience and effect layer.
 */

export type AudioScene = "void" | "tree" | "goals" | "ripple" | "passport" | "atlas" | "projects";
export type AudioEffect = "select" | "back" | "confirm" | "error";

type Prefs = { music: boolean; effects: boolean; volume: number };

const KEY = "earthos.audio.v1";
const DEFAULTS: Prefs = { music: false, effects: false, volume: 0.5 };

let prefs: Prefs = DEFAULTS;
let loaded = false;
const listeners = new Set<() => void>();

function read() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return;
    const p = JSON.parse(raw) as Partial<Prefs>;
    prefs = {
      music: p.music === true,
      effects: p.effects === true,
      volume: typeof p.volume === "number" ? Math.max(0, Math.min(1, p.volume)) : DEFAULTS.volume,
    };
  } catch {
    /* storage unavailable: defaults */
  }
}

function persist() {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(prefs));
  } catch {
    /* storage unavailable: keep in memory */
  }
}

export function getAudioPrefs(): Prefs {
  read();
  return prefs;
}

export function subscribeAudio(listener: () => void) {
  read();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function notify() {
  for (const l of listeners) l();
}

type SceneShape = { base: number; fifth: number; filter: number; air: number; level: number };

/** Each scene is a slightly different drone: lower and drier for the engine, brighter for goals. */
const SCENES: Record<AudioScene, SceneShape> = {
  void: { base: 55, fifth: 82.5, filter: 210, air: 0.08, level: 0.2 },
  tree: { base: 73.42, fifth: 110, filter: 500, air: 0.12, level: 0.22 },
  goals: { base: 98, fifth: 146.83, filter: 900, air: 0.06, level: 0.18 },
  ripple: { base: 61.74, fifth: 92.5, filter: 330, air: 0.1, level: 0.22 },
  passport: { base: 110, fifth: 164.81, filter: 1150, air: 0.05, level: 0.18 },
  atlas: { base: 65.41, fifth: 98, filter: 390, air: 0.12, level: 0.22 },
  projects: { base: 87.31, fifth: 130.81, filter: 700, air: 0.08, level: 0.2 },
};

const EFFECTS: Record<AudioEffect, { notes: number[]; length: number; gap: number }> = {
  select: { notes: [880], length: 0.09, gap: 0 },
  back: { notes: [440], length: 0.09, gap: 0 },
  confirm: { notes: [660, 990], length: 0.13, gap: 0.09 },
  error: { notes: [320, 240], length: 0.16, gap: 0.1 },
};

type Voice = { stop: (fade: number) => void };

class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private effectBus: GainNode | null = null;
  private voice: Voice | null = null;
  private voiceScene: AudioScene | null = null;
  private scene: AudioScene = "void";

  private ensure(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (this.ctx) return this.ctx;
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    try {
      const ctx = new Ctor();
      const master = ctx.createGain();
      master.gain.value = prefs.volume * 0.9;
      master.connect(ctx.destination);
      const musicBus = ctx.createGain();
      musicBus.gain.value = 0.9;
      musicBus.connect(master);
      const effectBus = ctx.createGain();
      effectBus.gain.value = 0.9;
      effectBus.connect(master);
      this.ctx = ctx;
      this.master = master;
      this.musicBus = musicBus;
      this.effectBus = effectBus;
      return ctx;
    } catch {
      return null;
    }
  }

  /** Called from a user gesture; harmless if it is called at any other time. */
  unlock() {
    const ctx = this.ensure();
    if (ctx && ctx.state === "suspended") void ctx.resume();
  }

  setScene(scene: AudioScene) {
    this.scene = scene;
    read();
    if (!prefs.music) return;
    if (this.voiceScene === scene && this.voice) return;
    this.startVoice(scene);
  }

  setPrefs(patch: Partial<Prefs>) {
    read();
    prefs = {
      ...prefs,
      ...patch,
      volume:
        typeof patch.volume === "number" ? Math.max(0, Math.min(1, patch.volume)) : prefs.volume,
    };
    persist();
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(prefs.volume * 0.9, this.ctx.currentTime, 0.15);
    }
    if (!prefs.music) this.stopMusic(0.8);
    else {
      this.unlock();
      if (this.voiceScene !== this.scene) this.startVoice(this.scene);
    }
    notify();
  }

  stopMusic(fade = 1.2) {
    this.voice?.stop(fade);
    this.voice = null;
    this.voiceScene = null;
  }

  private startVoice(scene: AudioScene) {
    const ctx = this.ensure();
    if (!ctx || !this.musicBus) return;
    this.unlock();
    const shape = SCENES[scene];
    this.voice?.stop(1.4);
    this.voice = null;

    const out = ctx.createGain();
    out.gain.value = 0;
    out.connect(this.musicBus);

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = shape.filter;
    filter.Q.value = 0.7;
    filter.connect(out);

    const oscs: OscillatorNode[] = [];
    const addOsc = (freq: number, type: OscillatorType, gainValue: number) => {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = gainValue;
      osc.connect(g).connect(filter);
      osc.start();
      oscs.push(osc);
    };
    addOsc(shape.base, "sine", 0.5);
    addOsc(shape.fifth, "triangle", 0.16);

    // Slow detune drift so the bed never sits perfectly still.
    const drift = ctx.createOscillator();
    drift.frequency.value = 0.05 + (shape.base % 7) * 0.004;
    const driftGain = ctx.createGain();
    driftGain.gain.value = 3.5;
    drift.connect(driftGain);
    if (oscs[1]) driftGain.connect(oscs[1].detune);
    drift.start();
    oscs.push(drift);

    // Filtered noise for air.
    let noise: AudioBufferSourceNode | null = null;
    if (shape.air > 0.001) {
      const seconds = 5;
      const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < data.length; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3.2;
      }
      noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const band = ctx.createBiquadFilter();
      band.type = "bandpass";
      band.frequency.value = shape.filter * 1.4;
      band.Q.value = 0.6;
      const air = ctx.createGain();
      air.gain.value = shape.air;
      noise.connect(band).connect(air).connect(out);
      noise.start();
    }

    const now = ctx.currentTime;
    out.gain.linearRampToValueAtTime(shape.level, now + 2.8);

    this.voiceScene = scene;
    this.voice = {
      stop: (fade: number) => {
        try {
          const at = ctx.currentTime;
          out.gain.cancelScheduledValues(at);
          out.gain.setValueAtTime(out.gain.value, at);
          out.gain.linearRampToValueAtTime(0, at + fade);
          window.setTimeout(
            () => {
              for (const o of oscs) {
                try {
                  o.stop();
                } catch {
                  /* already stopped */
                }
              }
              try {
                noise?.stop();
              } catch {
                /* already stopped */
              }
              out.disconnect();
            },
            fade * 1000 + 120,
          );
        } catch {
          out.disconnect();
        }
      },
    };
  }

  playEffect(kind: AudioEffect) {
    read();
    if (!prefs.effects) return;
    const ctx = this.ensure();
    if (!ctx || !this.effectBus) return;
    this.unlock();
    const shape = EFFECTS[kind];
    const start = ctx.currentTime;
    shape.notes.forEach((freq, i) => {
      const at = start + i * shape.gap;
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, at);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.linearRampToValueAtTime(0.18, at + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + shape.length);
      osc.connect(gain).connect(this.effectBus as GainNode);
      osc.start(at);
      osc.stop(at + shape.length + 0.05);
    });
  }
}

export const audio = new AudioEngine();

export function sceneForPath(pathname: string): AudioScene {
  const p = pathname.replace(/\/+$/, "") || "/";
  if (p === "/planet") return "tree";
  if (p === "/discover" || p === "/sdgs" || p.startsWith("/sdgs/")) return "goals";
  if (p === "/ripple") return "ripple";
  if (p.startsWith("/passports")) return "passport";
  if (p === "/atlas") return "atlas";
  if (p.startsWith("/projects")) return "projects";
  return "void";
}
