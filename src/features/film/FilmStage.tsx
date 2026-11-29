import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useRouter } from "@tanstack/react-router";
import { gsap } from "gsap";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { cn } from "@/lib/utils";
import { Earth } from "./Earth";
import { Network } from "./Network";
import { createAmbience } from "./ambience";
import { audio } from "@/features/audio/engine";
import { CAMERA, FILM_DURATION, SHOTS, shotIndexAt, type Keyframe } from "./shots";
import type { FilmRef } from "./film-state";

/**
 * The film.
 *
 * One clock (`film.current.t`) drives everything: camera, light, network, goals, copy. Because the
 * whole edit is a function of t, it is seekable, skippable, replayable and — with reduced motion —
 * replaceable by a static, text-led poster without losing any of the message.
 */

function sampleCamera(t: number): Keyframe {
  let i = 0;
  while (i < CAMERA.length - 2 && t > CAMERA[i + 1]!.t) i++;
  const a = CAMERA[i]!;
  const b = CAMERA[i + 1]!;
  const span = Math.max(0.001, b.t - a.t);
  const x = Math.min(1, Math.max(0, (t - a.t) / span));
  const e = x * x * (3 - 2 * x);
  const mix = (p: [number, number, number], q: [number, number, number]): [number, number, number] => [
    p[0] + (q[0] - p[0]) * e,
    p[1] + (q[1] - p[1]) * e,
    p[2] + (q[2] - p[2]) * e,
  ];
  return { t, pos: mix(a.pos, b.pos), look: mix(a.look, b.look), fov: a.fov + (b.fov - a.fov) * e };
}

function CameraRig({ film }: { film: FilmRef }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const look = useMemo(() => new THREE.Vector3(), []);
  const lastFov = useRef(0);

  useFrame(() => {
    const t = film.current.t;
    const k = sampleCamera(t);
    // A breath of handheld drift keeps the moves from feeling like a keyframe tween.
    const driftX = Math.sin(t * 0.63) * 0.014 + Math.sin(t * 1.71) * 0.004;
    const driftY = Math.cos(t * 0.51) * 0.011;
    camera.position.set(k.pos[0] + driftX, k.pos[1] + driftY, k.pos[2]);
    look.set(k.look[0], k.look[1], k.look[2]);
    camera.lookAt(look);
    if (Math.abs(lastFov.current - k.fov) > 0.01) {
      camera.fov = k.fov;
      camera.updateProjectionMatrix();
      lastFov.current = k.fov;
    }
  });
  return null;
}

function Accented({ text, accent }: { text: string; accent?: string | undefined }) {
  if (!accent || !text.includes(accent)) return <>{text}</>;
  const [before, ...rest] = text.split(accent);
  return (
    <>
      {before}
      <em className="not-italic text-biolume">{accent}</em>
      {rest.join(accent)}
    </>
  );
}

export default function FilmStage({ onEnter }: { onEnter: () => void }) {
  const router = useRouter();
  const [shot, setShot] = useState(0);
  const [done, setDone] = useState(false);
  const [paused, setPaused] = useState(false);
  const [sound, setSound] = useState<"off" | "on" | "unavailable">("off");
  const [replayKey, setReplayKey] = useState(0);
  const film = useRef({ t: 0 });
  const bar = useRef<HTMLSpanElement>(null);
  const pausedRef = useRef(false);
  const bed = useRef<{ stop: () => void } | null>(null);
  const doneRef = useRef(false);

  pausedRef.current = paused;

  // The clock. gsap.ticker is the animation frame loop, so nothing runs in a background tab.
  useEffect(() => {
    film.current.t = 0;
    doneRef.current = false;
    const onTick = (_time: number, deltaMs: number) => {
      if (pausedRef.current || doneRef.current) return;
      const dt = Math.min(0.08, deltaMs / 1000);
      film.current.t = Math.min(FILM_DURATION, film.current.t + dt);
      const t = film.current.t;
      if (bar.current) bar.current.style.transform = `scaleX(${t / FILM_DURATION})`;
      const idx = shotIndexAt(t);
      setShot((s) => (s === idx ? s : idx));
      if (t >= FILM_DURATION) {
        doneRef.current = true;
        setDone(true);
        bed.current?.stop();
        bed.current = null;
        setSound("off");
      }
    };
    gsap.ticker.add(onTick);
    return () => gsap.ticker.remove(onTick);
  }, [replayKey]);

  const enter = useCallback(() => {
    bed.current?.stop();
    bed.current = null;
    onEnter();
  }, [onEnter]);

  // Escape leaves the film; nothing else is trapped.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") enter();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [enter]);

  useEffect(() => () => bed.current?.stop(), []);

  // Dev-only seek handle, so a specific frame can be inspected without waiting 45 seconds.
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    (window as unknown as { __film?: FilmRef }).__film = film;
  }, []);

  const toggleSound = () => {
    if (sound === "on") {
      bed.current?.stop();
      bed.current = null;
      setSound("off");
      return;
    }
    try {
      // One sound bed at a time: the site-wide ambience steps aside for the film.
      audio.stopMusic(0.6);
      bed.current = createAmbience();
      setSound("on");
    } catch {
      setSound("unavailable");
    }
  };

  // From the end card straight into the guided tour, with the film closed first.
  const startTour = () => {
    bed.current?.stop();
    bed.current = null;
    audio.stopMusic(0.6);
    onEnter();
    router.history.push("/guide");
  };

  const replay = () => {
    film.current.t = 0;
    doneRef.current = false;
    setDone(false);
    setShot(0);
    setPaused(false);
    if (bar.current) bar.current.style.transform = "scaleX(0)";
    setReplayKey((k) => k + 1);
  };

  const current = SHOTS[shot]!;

  return (
    <div
      role="region"
      aria-label="EARTH//OS — The Living Planet, a forty-five second introduction"
      className="fixed inset-0 z-[90] overflow-hidden bg-void"
    >
      <div className="absolute inset-0">
        <Canvas
          dpr={[1, 1.75]}
          gl={{ antialias: true, powerPreference: "high-performance", alpha: false }}
          camera={{ position: [0, 0.9, 16], fov: 30, near: 0.05, far: 80 }}
          aria-hidden
        >
          <color attach="background" args={["#020303"]} />
          <fog attach="fog" args={["#020303", 12, 34]} />
          <ambientLight intensity={0.08} />
          <CameraRig film={film} />
          <Earth film={film} />
          <Network film={film} />
        </Canvas>
      </div>

      {/* Vignette and grain sit above the canvas, below the type. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ background: "radial-gradient(120% 95% at 50% 45%, transparent 30%, rgba(2,3,3,0.55) 78%, #020303 100%)" }}
      />
      <div aria-hidden className="grain pointer-events-none absolute inset-0 opacity-70" />
      {/* Scrim: keeps the type readable wherever the planet happens to sit. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[46%]"
        style={{ background: "linear-gradient(to top, #020303 8%, rgba(2,3,3,0.86) 38%, rgba(2,3,3,0) 100%)" }}
      />

      {/* Type */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 mx-auto max-w-[1500px] px-6 pb-24 md:px-12 md:pb-28">
        <p className="eyebrow mb-5 text-biolume/70">
          {current.n} / 06 — {current.chapter}
        </p>
        <div key={`${current.id}-${replayKey}`} className={cn("film-copy", done && "opacity-0")} aria-hidden={done}>
          {current.lines.map((line, i) => (
            <h2
              key={line}
              className="font-display text-[13vw] leading-[0.88] text-bone sm:text-7xl md:text-8xl xl:text-[6.5rem]"
              style={{ animationDelay: `${0.18 + i * 0.22}s` }}
            >
              <Accented text={line} accent={current.accent} />
            </h2>
          ))}
          {current.sub && (
            <p
              className="mt-6 max-w-xl text-sm leading-relaxed text-lichen md:text-base"
              style={{ animationDelay: `${0.18 + current.lines.length * 0.22}s` }}
            >
              {current.sub}
            </p>
          )}
        </div>
      </div>

      {/* Chrome */}
      <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-4 px-5 py-5 md:px-10 md:py-6">
        <div className="flex items-baseline gap-3">
          <span className="font-mono text-xs tracking-[0.18em] text-bone">
            EARTH<span className="text-sprout">//</span>OS
          </span>
          <span className="hidden font-display text-sm italic text-lichen sm:inline">The Living Planet</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={enter}
            aria-label="Close the introduction"
            title="Close (Esc)"
            className="rounded-sm border border-hairline bg-void/60 px-2.5 py-1.5 font-mono text-xs leading-none text-lichen backdrop-blur transition-colors hover:border-sprout/60 hover:text-bone"
          >
            ✕
          </button>
          <button
            type="button"
            onClick={toggleSound}
            aria-pressed={sound === "on"}
            className="rounded-sm border border-hairline bg-void/60 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-lichen backdrop-blur transition-colors hover:border-sprout/60 hover:text-bone"
          >
            {sound === "on" ? "Sound on" : sound === "unavailable" ? "No audio" : "Sound off"}
          </button>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="rounded-sm border border-hairline bg-void/60 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-lichen backdrop-blur transition-colors hover:border-sprout/60 hover:text-bone"
          >
            {paused ? "Play" : "Pause"}
          </button>
          <button
            type="button"
            onClick={enter}
            className="rounded-sm bg-bone/95 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-void transition-colors hover:bg-sprout"
          >
            Skip intro
          </button>
        </div>
      </div>

      {/* Progress */}
      <div className="absolute inset-x-0 bottom-0 px-5 pb-5 md:px-10 md:pb-6">
        <div className="flex items-center gap-4">
          <div
            className="relative h-px flex-1 bg-bone/15"
            role="progressbar"
            aria-label="Film progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={done ? 100 : undefined}
          >
            <span ref={bar} className="absolute inset-0 origin-left bg-biolume/80" style={{ transform: "scaleX(0)" }} />
            <div className="absolute inset-0 flex justify-between">
              {SHOTS.map((s) => (
                <span key={s.id} className="h-px w-px bg-bone/40" />
              ))}
            </div>
          </div>
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-lichen">
            {done ? "End" : paused ? "Paused" : "Playing"} · 0:45
          </span>
        </div>
      </div>

      {/* End card */}
      {done && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-void/55 px-6 backdrop-blur-[2px]">
          <div className="max-w-2xl text-center">
            <p className="eyebrow">From problems to possibilities</p>
            <h2 className="mt-4 font-display text-5xl leading-[0.95] text-bone md:text-7xl">
              EARTH<span className="text-sprout">//</span>OS
            </h2>
            <p className="mx-auto mt-5 max-w-md text-sm leading-relaxed text-lichen">
              Earth is a living, interconnected system. EARTH//OS helps you understand its challenges,
              explore their connections and discover possibilities for change.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={enter}
                className="rounded-sm bg-sprout px-6 py-3 font-mono text-[11px] uppercase tracking-[0.14em] text-void transition-colors hover:bg-bone"
              >
                Explore EARTH//OS →
              </button>
              <button
                type="button"
                onClick={replay}
                className="rounded-sm border border-hairline px-6 py-3 font-mono text-[11px] uppercase tracking-[0.14em] text-bone transition-colors hover:border-sprout/60 hover:text-sprout"
              >
                Watch again
              </button>
              <button
                type="button"
                onClick={startTour}
                className="rounded-sm border border-biolume/40 px-6 py-3 font-mono text-[11px] uppercase tracking-[0.14em] text-biolume transition-colors hover:border-biolume hover:text-bone"
              >
                Guided tour →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* The same words, for screen readers — the film's message never depends on WebGL. */}
      <div className="sr-only">
        <h2>EARTH//OS — The Living Planet</h2>
        <ol>
          {SHOTS.map((s) => (
            <li key={s.id}>
              {s.n}. {s.lines.join(" ")} {s.sub ?? ""}
            </li>
          ))}
        </ol>
        <p>
          Everything on Earth is connected. EARTH//OS is a sustainability intelligence platform built
          on the 17 United Nations Sustainable Development Goals.
        </p>
      </div>
    </div>
  );
}

/**
 * Reduced-motion alternative: no canvas, no camera, no timing. The same six statements, the same
 * call to action, and a still planetary field rendered in CSS.
 */
export function StaticIntro({ onEnter }: { onEnter: () => void }) {
  return (
    <div className="fixed inset-0 z-[90] overflow-y-auto bg-void">
      <div className="relative mx-auto flex min-h-full max-w-[1100px] flex-col justify-center px-6 py-20 md:px-10">
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-1/2 size-[42rem] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-70"
          style={{
            background:
              "radial-gradient(circle at 38% 34%, rgba(28,86,88,0.55) 0%, rgba(10,32,40,0.5) 42%, rgba(2,3,3,1) 72%)",
            boxShadow: "0 0 120px 20px rgba(140,235,208,0.08)",
          }}
        />
        <div className={cn("relative")}>
          <p className="eyebrow text-biolume/70">The Living Planet</p>
          <h2 className="mt-4 max-w-3xl font-display text-5xl leading-[0.95] text-bone md:text-7xl">
            Earth is a system, <em className="text-sprout">not a backdrop.</em>
          </h2>
          <ul className="mt-10 grid gap-3 border-l border-hairline pl-5 sm:grid-cols-2">
            {SHOTS.map((s) => (
              <li key={s.id}>
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-lichen">{s.n}</span>
                <p className="mt-1 font-display text-2xl leading-tight text-bone">{s.lines.join(" ")}</p>
                {s.sub && <p className="mt-1 text-xs leading-relaxed text-lichen">{s.sub}</p>}
              </li>
            ))}
          </ul>
          <p className="mt-10 max-w-xl text-sm leading-relaxed text-lichen">
            This introduction was opened with reduced motion enabled, so it is shown as a still
            sequence. The full animation is available by turning off the reduced-motion setting.
          </p>
          <button
            type="button"
            onClick={onEnter}
            className="mt-8 rounded-sm bg-sprout px-6 py-3 font-mono text-[11px] uppercase tracking-[0.14em] text-void transition-colors hover:bg-bone"
          >
            Explore EARTH//OS →
          </button>
        </div>
      </div>
    </div>
  );
}
