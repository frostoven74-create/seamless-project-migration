import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { GOALS, LINKS, pad } from "@/features/sdg/sdgs";
import { filmLayers } from "./shots";
import type { FilmRef } from "./film-state";

/**
 * The visual argument of the film, layered over the planet:
 *   1. filaments  — mycelium-like paths across the surface ("everything is connected")
 *   2. challenges — eight propagating nodes ("our challenges don't exist alone")
 *   3. goals      — the 17 orbital markers, real numbers, official colours
 *   4. arcs       — the 50 relationships already recorded in the data layer
 *
 * Nothing here is decorative randomness that claims to mean something: the goal count, the
 * numbers and the arcs all come from the product's own verified data.
 */

/** Official UN SDG identity colours, mirrored from the --sdg-* tokens in src/styles.css. */
const SDG_HEX = [
  "#E5243B", "#DDA63A", "#4C9F38", "#C5192D", "#FF3A21", "#26BDE2", "#FCC30B", "#A21942", "#FD6925",
  "#DD1367", "#FD9D24", "#BF8B2E", "#3F7E44", "#0A97D9", "#56C02B", "#00689D", "#19486A",
];

/** The eight challenge families the film names, matching the categories the platform models. */
const CHALLENGE_KEYS = [
  "climate",
  "biodiversity",
  "water",
  "pollution",
  "food",
  "inequality",
  "education",
  "resources",
] as const;

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randomUnit(rnd: () => number) {
  const u = rnd() * 2 - 1;
  const th = rnd() * Math.PI * 2;
  const r = Math.sqrt(1 - u * u);
  return new THREE.Vector3(r * Math.cos(th), u, r * Math.sin(th));
}

/** Evenly distributed points on a sphere — used for the goal shell and challenge nodes. */
function fibonacci(count: number, radius: number) {
  const pts: THREE.Vector3[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const th = i * golden;
    pts.push(new THREE.Vector3(Math.cos(th) * r, y, Math.sin(th) * r).multiplyScalar(radius));
  }
  return pts;
}

/** Great-circle path with a gentle wobble, so filaments read as grown rather than geometric. */
function filament(a: THREE.Vector3, b: THREE.Vector3, radius: number, wobble: number, rnd: () => number) {
  const pts: THREE.Vector3[] = [];
  const steps = 26;
  const axis = new THREE.Vector3().crossVectors(a, b).normalize();
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const p = a.clone().lerp(b, u).normalize();
    const bend = Math.sin(u * Math.PI) * wobble;
    p.applyAxisAngle(axis, bend * Math.sin(u * 3.1 + rnd() * 0.4));
    p.multiplyScalar(radius + Math.sin(u * Math.PI * 3) * 0.006);
    pts.push(p);
  }
  return pts;
}

function segmentsGeometry(paths: THREE.Vector3[][]) {
  const positions: number[] = [];
  for (const path of paths) {
    for (let i = 0; i < path.length - 1; i++) {
      const a = path[i]!;
      const b = path[i + 1]!;
      positions.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  return g;
}

function numberTexture(colour: string, n: number) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  g.addColorStop(0, "rgba(255,255,255,0.95)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(64, 64, 60, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(64, 64, 30, 0, Math.PI * 2);
  ctx.fillStyle = colour;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.font = "600 30px ui-monospace, SFMono-Regular, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(pad(n), 64, 66);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function Network({ film }: { film: FilmRef }) {
  const group = useRef<THREE.Group>(null);
  const filamentsMat = useRef<THREE.LineBasicMaterial>(null);
  const synergyMat = useRef<THREE.LineBasicMaterial>(null);
  const tradeoffMat = useRef<THREE.LineBasicMaterial>(null);
  const challengeRef = useRef<THREE.Points>(null);
  const goalGroup = useRef<THREE.Group>(null);
  const challengeMat = useRef<THREE.PointsMaterial>(null);

  const goalPositions = useMemo(() => fibonacci(GOALS.length, 1.62), []);

  const { filamentGeo, challengeGeo } = useMemo(() => {
    const rnd = mulberry32(77);
    const paths: THREE.Vector3[][] = [];
    for (let i = 0; i < 34; i++) {
      const a = randomUnit(rnd);
      const b = randomUnit(rnd);
      paths.push(filament(a, b, 1.012, 0.16, rnd));
      // one short spur off each trunk: mycelium branches
      const mid = a.clone().lerp(b, 0.45).normalize();
      paths.push(filament(mid, randomUnit(rnd), 1.01, 0.12, rnd).slice(0, 12));
    }

    const nodes = fibonacci(CHALLENGE_KEYS.length, 1.03);
    const arr = new Float32Array(nodes.length * 3);
    nodes.forEach((p, i) => arr.set([p.x, p.y, p.z], i * 3));

    const cg = new THREE.BufferGeometry();
    cg.setAttribute("position", new THREE.Float32BufferAttribute(arr, 3));
    return { filamentGeo: segmentsGeometry(paths), challengeGeo: cg };
  }, []);

  const { synergyGeo, tradeoffGeo } = useMemo(() => {
    const posFor = (code: number) => goalPositions[code - 1]!;
    const synergy: THREE.Vector3[][] = [];
    const tradeoff: THREE.Vector3[][] = [];
    for (const l of LINKS) {
      const a = posFor(l.a);
      const b = posFor(l.b);
      if (!a || !b) continue;
      const mid = a.clone().add(b).multiplyScalar(0.5);
      // Lift each arc clear of the planet so it reads as an orbit, not a chord drawn on the disc.
      const lift = 2.32 - mid.length() * 0.1;
      mid.normalize().multiplyScalar(lift);
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
      (l.kind === "synergy" ? synergy : tradeoff).push(curve.getPoints(28));
    }
    return { synergyGeo: segmentsGeometry(synergy), tradeoffGeo: segmentsGeometry(tradeoff) };
  }, [goalPositions]);

  const sprites = useMemo(
    () => GOALS.map((g) => ({ goal: g.code, tex: numberTexture(SDG_HEX[g.code - 1] ?? "#8CEBD0", g.code) })),
    [],
  );

  useFrame(() => {
    const t = film.current.t;
    const L = filmLayers(t);

    if (group.current) {
      group.current.rotation.y = 0.35 + t * 0.035;
      group.current.rotation.x = 0.12;
      group.current.rotation.z = -0.18;
    }
    if (filamentsMat.current) filamentsMat.current.opacity = L.network * 0.3;
    if (challengeMat.current) {
      challengeMat.current.opacity = L.challenges * 0.9;
      challengeMat.current.size = 0.05 + 0.016 * Math.sin(t * 3.2);
    }
    if (synergyMat.current) {
      synergyMat.current.opacity = L.goals * (0.10 + 0.22 * L.solutions);
      synergyMat.current.color.lerpColors(
        new THREE.Color("#8CEBD0"),
        new THREE.Color("#4BBE83"),
        L.solutions,
      );
    }
    if (tradeoffMat.current) {
      tradeoffMat.current.opacity = L.goals * 0.11 * (1 - 0.6 * L.solutions);
      tradeoffMat.current.color.lerpColors(
        new THREE.Color("#C9B87A"),
        new THREE.Color("#8CEBD0"),
        L.solutions * 0.5,
      );
    }
    if (goalGroup.current) {
      goalGroup.current.visible = L.goals > 0.01;
      const s = 0.86 + 0.14 * L.goals;
      goalGroup.current.scale.setScalar(s);
    }
  });

  return (
    <group ref={group}>
      <lineSegments geometry={filamentGeo}>
        <lineBasicMaterial
          ref={filamentsMat}
          color="#8CEBD0"
          transparent
          opacity={0}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </lineSegments>

      <points geometry={challengeGeo}>
        <pointsMaterial
          ref={challengeMat}
          color="#C9B87A"
          size={0.06}
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          sizeAttenuation
        />
      </points>

      <group ref={goalGroup} visible={false}>
        {sprites.map(({ goal, tex }, i) => (
          <sprite key={goal} position={goalPositions[i]!} scale={0.115}>
            <spriteMaterial map={tex} transparent depthWrite={false} />
          </sprite>
        ))}
      </group>

      <lineSegments geometry={synergyGeo}>
        <lineBasicMaterial
          ref={synergyMat}
          color="#8CEBD0"
          transparent
          opacity={0}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </lineSegments>
      <lineSegments geometry={tradeoffGeo}>
        <lineBasicMaterial
          ref={tradeoffMat}
          color="#C9B87A"
          transparent
          opacity={0}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </lineSegments>
    </group>
  );
}
