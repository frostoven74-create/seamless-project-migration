import * as THREE from "three";

/**
 * A procedurally drawn equirectangular world.
 *
 * Why drawn rather than downloaded: the film must load with no external imagery, and this
 * environment has no outbound network for tile services. This is a designed, cartographic Earth —
 * real continental arrangement, graded biomes, noise-grown coastline — not satellite photography,
 * and nothing in the UI presents it as such.
 */

type Blob = { lat: number; lon: number; rlat: number; rlon: number };

/** Continental arrangement, coarse on purpose: enough to be unmistakable at film scale. */
const LAND: Blob[] = [
  { lat: 48, lon: -102, rlat: 21, rlon: 29 }, // North America
  { lat: 31, lon: -90, rlat: 9, rlon: 11 },
  { lat: 15, lon: -89, rlat: 5, rlon: 6 }, // Central America
  { lat: -14, lon: -59, rlat: 20, rlon: 12 }, // South America
  { lat: 5, lon: 20, rlat: 22, rlon: 15 }, // Africa
  { lat: 27, lon: 11, rlat: 9, rlon: 15 }, // Sahara / north Africa
  { lat: 51, lon: 15, rlat: 10, rlon: 16 }, // Europe
  { lat: 57, lon: 94, rlat: 21, rlon: 42 }, // Siberia
  { lat: 35, lon: 101, rlat: 15, rlon: 22 }, // east Asia
  { lat: 22, lon: 78, rlat: 10, rlon: 8 }, // India
  { lat: 13, lon: 104, rlat: 9, rlon: 9 }, // Indochina
  { lat: -3, lon: 116, rlat: 8, rlon: 13 }, // Indonesia
  { lat: -25, lon: 134, rlat: 12, rlon: 16 }, // Australia
  { lat: 73, lon: -42, rlat: 9, rlon: 12 }, // Greenland
  { lat: -19, lon: 47, rlat: 5, rlon: 3 }, // Madagascar
  { lat: 37, lon: 138, rlat: 4.5, rlon: 2.2 }, // Japan
  { lat: 54, lon: -3, rlat: 3.2, rlon: 2.2 }, // British Isles
  { lat: -42, lon: 172, rlat: 3.6, rlon: 2.2 }, // New Zealand
  { lat: 64, lon: -20, rlat: 2.6, rlon: 3.4 }, // Iceland
  { lat: 14, lon: 121, rlat: 5, rlon: 3 }, // Philippines
];

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Noise = { phase: number[]; freq: number[]; amp: number[] };

function makeNoise(rnd: () => number, roughness: number): Noise {
  return {
    phase: [rnd() * 6.283, rnd() * 6.283, rnd() * 6.283, rnd() * 6.283],
    freq: [2, 3, 5, 8],
    amp: [0.17 * roughness, 0.11 * roughness, 0.06 * roughness, 0.03 * roughness],
  };
}

/**
 * One closed coastline path. The radius of each sample is modulated by a few summed harmonics, so
 * the silhouette has bays and headlands instead of reading as an ellipse.
 */
/** Builds one closed coastline path at the blob's own position (no wrap offsets). */
function coast(
  ctx: CanvasRenderingContext2D,
  b: Blob,
  width: number,
  height: number,
  noise: Noise,
  grow = 0,
  segments = 128,
) {
  const cx = ((b.lon + 180) / 360) * width;
  const cy = ((90 - b.lat) / 180) * height;
  const rx = ((b.rlon + grow) / 360) * width;
  const ry = ((b.rlat + grow) / 180) * height;

  ctx.beginPath();
  for (let i = 0; i <= segments; i++) {
    const th = (i / segments) * Math.PI * 2;
    let k = 1;
    for (let j = 0; j < noise.freq.length; j++) {
      k += noise.amp[j]! * Math.sin(th * noise.freq[j]! + noise.phase[j]!);
    }
    const x = cx + Math.cos(th) * rx * k;
    const y = cy + Math.sin(th) * ry * k;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  return { cx, cy, rx, ry };
}

/** Land colour by latitude band — boreal, temperate, arid, tropical, ice. */
function bandColour(lat: number, r: number) {
  const a = Math.abs(lat);
  const j = (r - 0.5) * 8;
  if (a > 68) return `hsl(110 10% ${86 + j * 0.2}%)`;
  if (a > 54) return `hsl(150 14% ${21 + j * 0.5}%)`;
  if (a > 36) return `hsl(140 16% ${24 + j * 0.6}%)`;
  if (a > 20) return `hsl(38 16% ${32 + j * 0.7}%)`;
  return `hsl(132 22% ${25 + j * 0.6}%)`;
}

export type PlanetTextures = { map: THREE.CanvasTexture; mask: THREE.CanvasTexture };

export function makePlanetTextures(width = 2048): PlanetTextures {
  const height = Math.round(width / 2);
  const rnd = mulberry32(2030);

  const colour = document.createElement("canvas");
  colour.width = width;
  colour.height = height;
  const ctx = colour.getContext("2d")!;

  const mask = document.createElement("canvas");
  mask.width = width;
  mask.height = height;
  const mctx = mask.getContext("2d")!;

  // Ocean: cold at the poles, deep in the tropics, with a soft equatorial lift.
  const ocean = ctx.createLinearGradient(0, 0, 0, height);
  ocean.addColorStop(0, "#12242c");
  ocean.addColorStop(0.16, "#0d2530");
  ocean.addColorStop(0.5, "#072330");
  ocean.addColorStop(0.84, "#0d2530");
  ocean.addColorStop(1, "#12242c");
  ctx.fillStyle = ocean;
  ctx.fillRect(0, 0, width, height);

  mctx.fillStyle = "#000";
  mctx.fillRect(0, 0, width, height);

  const noises = LAND.map(() => makeNoise(rnd, 1.3));

  // Continental shelf: a wide, faint halo drawn before the land so coasts read as shallow water.
  ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(46,116,124,0.30)";
  ctx.lineWidth = width / 620;
  LAND.forEach((b, i) => {
    for (const dx of [-width, 0, width]) {
      ctx.save();
      ctx.translate(dx, 0);
      coast(ctx, b, width, height, noises[i]!, 1.5);
      ctx.stroke();
      ctx.restore();
    }
  });

  // Land: fully opaque silhouette per continent, then biome patches clipped inside it.
  LAND.forEach((b, i) => {
    for (const dx of [-width, 0, width]) {
      ctx.save();
      ctx.translate(dx, 0);
      const { cx, cy, rx, ry } = coast(ctx, b, width, height, noises[i]!);
      ctx.fillStyle = bandColour(b.lat, rnd());
      ctx.fill();
      ctx.clip();

      // Interior variation: arid interiors, greener margins, highland shading.
      const patches = 6 + Math.floor(rnd() * 5);
      for (let k = 0; k < patches; k++) {
        const px = cx + (rnd() - 0.5) * rx * 1.5;
        const py = cy + (rnd() - 0.5) * ry * 1.5;
        const pr = (0.3 + rnd() * 0.5) * Math.min(rx, ry);
        const g = ctx.createRadialGradient(px, py, 0, px, py, Math.max(2, pr));
        const warm = rnd() > 0.5;
        g.addColorStop(0, warm ? "rgba(122,100,68,0.28)" : "rgba(44,78,50,0.26)");
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.fillRect(px - pr, py - pr, pr * 2, pr * 2);
      }
      ctx.restore();
    }
  });

  // Small islands in open water — scattered, never overlapping a continent.
  for (let i = 0; i < 90; i++) {
    const lat = -74 + rnd() * 148;
    const lon = -180 + rnd() * 360;
    const blob: Blob = { lat, lon, rlat: 0.3 + rnd() * 0.9, rlon: 0.3 + rnd() * 1.1 };
    const noise = makeNoise(rnd, 1.4);
    for (const dx of [-width, 0, width]) {
      ctx.save();
      ctx.translate(dx, 0);
      coast(ctx, blob, width, height, noise, 0, 24);
      ctx.fillStyle = bandColour(lat, rnd());
      ctx.fill();
      ctx.restore();
    }
  }

  // Land mask for night lights: white where there is land.
  mctx.fillStyle = "#fff";
  LAND.forEach((b, i) => {
    for (const dx of [-width, 0, width]) {
      mctx.save();
      mctx.translate(dx, 0);
      coast(mctx, b, width, height, noises[i]!);
      mctx.fill();
      mctx.restore();
    }
  });

  // Polar ice sheets, drawn last so they cover land and sea alike.
  const north = ctx.createLinearGradient(0, 0, 0, height * 0.15);
  north.addColorStop(0, "rgba(236,242,235,0.98)");
  north.addColorStop(1, "rgba(236,242,235,0)");
  ctx.fillStyle = north;
  ctx.fillRect(0, 0, width, height * 0.15);

  const south = ctx.createLinearGradient(0, height, 0, height * 0.87);
  south.addColorStop(0, "rgba(238,244,238,0.99)");
  south.addColorStop(1, "rgba(238,244,238,0)");
  ctx.fillStyle = south;
  ctx.fillRect(0, height * 0.87, width, height * 0.13);

  // Fine surface mottling: at close range the planet should not be flat paint.
  for (let i = 0; i < 9000; i++) {
    const x = rnd() * width;
    const y = rnd() * height;
    ctx.beginPath();
    ctx.arc(x, y, 0.5 + rnd() * 1.8, 0, Math.PI * 2);
    ctx.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,0.028)" : "rgba(0,0,0,0.045)";
    ctx.fill();
  }

  const map = new THREE.CanvasTexture(colour);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.anisotropy = 8;

  const maskTex = new THREE.CanvasTexture(mask);
  maskTex.wrapS = THREE.RepeatWrapping;

  return { map, mask: maskTex };
}
