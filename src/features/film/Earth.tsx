import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { makePlanetTextures } from "./planet-texture";
import { filmLayers } from "./shots";
import type { FilmRef } from "./film-state";

/**
 * The planet: one lit sphere, one cloud shell, one atmosphere shell.
 *
 * Nothing is downloaded. The surface comes from a procedural equirectangular canvas, so the film
 * costs no asset weight and cannot break on a missing texture. Lighting is a real directional
 * terminator rather than a painted gradient — that is what makes the reveal read as a photograph
 * of a lit object instead of an illustration.
 */

const VERT = /* glsl */ `
  varying vec3 vNormalW;
  varying vec3 vWorld;
  varying vec2 vUv;
  varying vec3 vPos;
  void main() {
    vUv = uv;
    vPos = position;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform sampler2D uMask;
  uniform vec3 uSun;
  uniform vec3 uCyan;
  uniform vec3 uGold;
  uniform float uTime;
  uniform float uNetwork;
  uniform float uNight;

  varying vec3 vNormalW;
  varying vec3 vWorld;
  varying vec2 vUv;
  varying vec3 vPos;

  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
  vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

  float snoise(vec3 v) {
    const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod289(i);
    vec4 p = permute(permute(permute(
      i.z + vec4(0.0, i1.z, i2.z, 1.0))
      + i.y + vec4(0.0, i1.y, i2.y, 1.0))
      + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 0.142857142857;
    vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
  }

  void main() {
    vec3 N = normalize(vNormalW);
    vec3 S = normalize(uSun);
    vec3 sp = normalize(vPos);

    vec3 base = texture2D(uMap, vUv).rgb;
    float land = texture2D(uMask, vUv).r;

    float ndl = dot(N, S);
    float day = smoothstep(-0.10, 0.30, ndl);

    vec3 col = base * (0.09 + 1.38 * day);
    col *= mix(vec3(1.0), vec3(1.06, 1.01, 0.94), day);

    // Warm the terminator: the thin band where the sun grazes the surface.
    float term = 1.0 - smoothstep(0.0, 0.34, abs(ndl));
    col += uGold * term * 0.14;

    // City light: sparse high-frequency pinpricks, land only, night side only.
    float city = step(0.93, snoise(sp * 132.0)) * step(0.58, snoise(sp * 19.0)) * land;
    col += vec3(1.0, 0.84, 0.58) * city * (1.0 - day) * uNight * 0.85;

    // The bioluminescent network surfaces through the dark hemisphere.
    float r1 = 1.0 - abs(snoise(sp * 4.2 + vec3(0.0, uTime * 0.018, 0.0)));
    float r2 = 1.0 - abs(snoise(sp * 9.5 - vec3(uTime * 0.012, 0.0, 0.0)));
    float veins = pow(clamp(r1 * r2 * 1.35, 0.0, 1.0), 6.0);
    col += uCyan * veins * uNetwork * (0.22 + 0.9 * (1.0 - day)) * 1.6;

    // Slight horizon falloff keeps the limb from looking like a flat disc.
    vec3 V = normalize(cameraPosition - vWorld);
    float ndv = dot(N, V);
    col *= 0.74 + 0.34 * smoothstep(-0.3, 0.7, ndv);

    // Aerial perspective: a thin atmospheric veil that thickens towards the limb. Without it the
    // surface reads as flat paint at grazing angles.
    float haze = pow(1.0 - clamp(ndv, 0.0, 1.0), 2.6);
    col = mix(col, vec3(0.15, 0.28, 0.31), 0.03 + 0.22 * haze);

    gl_FragColor = vec4(col, 1.0);
    // A raw ShaderMaterial writes straight to the framebuffer, so encode to sRGB here.
    // (The <colorspace_fragment> chunk is only linkable inside three's built-in materials.)
    gl_FragColor.rgb = pow(clamp(gl_FragColor.rgb, 0.0, 1.0), vec3(0.4545));
  }
`;

const CLOUD_VERT = /* glsl */ `
  varying vec3 vN;
  varying vec3 vP;
  void main() {
    vN = normalize(mat3(modelMatrix) * normal);
    vP = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const CLOUD_FRAG = /* glsl */ `
  uniform vec3 uSun;
  uniform float uTime;
  uniform float uClouds;
  varying vec3 vN;
  varying vec3 vP;

  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
  vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

  float snoise(vec3 v) {
    const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod289(i);
    vec4 p = permute(permute(permute(
      i.z + vec4(0.0, i1.z, i2.z, 1.0))
      + i.y + vec4(0.0, i1.y, i2.y, 1.0))
      + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 0.142857142857;
    vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
  }

  float fbm(vec3 p) {
    float s = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      s += a * snoise(p);
      p *= 2.03;
      a *= 0.5;
    }
    return s;
  }

  void main() {
    vec3 p = normalize(vP);
    float n = fbm(p * 2.7 + vec3(uTime * 0.008, uTime * 0.003, 0.0));
    n += 0.35 * fbm(p * 6.1 - vec3(uTime * 0.011, 0.0, 0.0));
    float a = smoothstep(0.02, 0.62, n) * uClouds * 0.55;

    float d = smoothstep(-0.18, 0.42, dot(normalize(vN), normalize(uSun)));
    vec3 c = mix(vec3(0.30, 0.40, 0.42), vec3(1.0, 0.99, 0.95), d);
    gl_FragColor = vec4(c, a * 0.72);
    gl_FragColor.rgb = pow(clamp(gl_FragColor.rgb, 0.0, 1.0), vec3(0.4545));
  }
`;

const ATMO_VERT = /* glsl */ `
  varying vec3 vNormalV;
  void main() {
    vNormalV = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const ATMO_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uStrength;
  varying vec3 vNormalV;
  void main() {
    // View-space fresnel: near zero facing the camera, near one at the limb. Front faces only, so
    // the glow sits on the planet's edge instead of forming a hard ring outside it.
    float f = 1.0 - clamp(dot(normalize(vNormalV), vec3(0.0, 0.0, 1.0)), 0.0, 1.0);
    float i = pow(f, 2.6);
    gl_FragColor = vec4(uColor * i * 1.05, i * uStrength);
  }
`;

export function Earth({ film }: { film: FilmRef }) {
  const textures = useMemo(() => makePlanetTextures(1024), []);
  const surface = useRef<THREE.Mesh>(null);
  const cloudRef = useRef<THREE.Mesh>(null);
  const group = useRef<THREE.Group>(null);

  const sun = useMemo(() => new THREE.Vector3(-0.62, 0.42, 0.66).normalize(), []);

  const uniforms = useMemo(
    () => ({
      uMap: { value: textures.map },
      uMask: { value: textures.mask },
      uSun: { value: sun },
      uCyan: { value: new THREE.Color("#8CEBD0") },
      uGold: { value: new THREE.Color("#C9B87A") },
      uTime: { value: 0 },
      uNetwork: { value: 0 },
      uNight: { value: 0.3 },
    }),
    [textures, sun],
  );

  const cloudUniforms = useMemo(
    () => ({
      uSun: { value: sun },
      uTime: { value: 0 },
      uClouds: { value: 1 },
    }),
    [sun],
  );

  const atmoUniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color("#8CEBD0") },
      uStrength: { value: 0.9 },
    }),
    [],
  );

  useFrame(() => {
    const t = film.current.t;
    const L = filmLayers(t);
    uniforms.uTime.value = t;
    uniforms.uNetwork.value = L.network;
    uniforms.uNight.value = L.nightLights;
    cloudUniforms.uTime.value = t;
    cloudUniforms.uClouds.value = L.clouds;
    atmoUniforms.uStrength.value = 0.42 + 0.3 * L.glow;

    if (group.current) {
      group.current.rotation.y = 0.35 + t * 0.035;
      group.current.position.y = 0;
    }
    if (cloudRef.current) cloudRef.current.rotation.y = t * 0.012;
    if (surface.current) surface.current.rotation.y = -t * 0.004;
  });

  return (
    <group ref={group} rotation={[0.12, 0, -0.18]}>
      <mesh ref={surface}>
        <sphereGeometry args={[1, 128, 96]} />
        <shaderMaterial vertexShader={VERT} fragmentShader={FRAG} uniforms={uniforms} />
      </mesh>

      <mesh ref={cloudRef} scale={1.012}>
        <sphereGeometry args={[1, 96, 64]} />
        <shaderMaterial
          vertexShader={CLOUD_VERT}
          fragmentShader={CLOUD_FRAG}
          uniforms={cloudUniforms}
          transparent
          depthWrite={false}
        />
      </mesh>

      <mesh scale={1.13}>
        <sphereGeometry args={[1, 64, 48]} />
        <shaderMaterial
          vertexShader={ATMO_VERT}
          fragmentShader={ATMO_FRAG}
          uniforms={atmoUniforms}
          transparent
          side={THREE.FrontSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}
