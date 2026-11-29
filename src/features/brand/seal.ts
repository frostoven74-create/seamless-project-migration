/**
 * The TERRAVISION-OS seal, drawn as SVG so it stays sharp at 16 px and can be animated.
 *
 * It is built as three separate documents — the paper disc with its two green rules, the
 * circular lettering, and the globe — because the favicon rotates the lettering and breathes
 * the globe independently of the rest.
 */

const INK = "#2f6a1d";
const PAPER = "#f2f0e8";
const LETTER = "#59605a";

const VIEW = 128;
const C = 64;
const OUTER_R = 58;
const INNER_R = 42;
const TEXT_R = 46.8;
const GLOBE_R = 36;
// The land silhouette is projected at a 37 unit radius; the globe is drawn at GLOBE_R.
const LAND_SCALE = GLOBE_R / 37;

const WORD = "TERRAVISION-OS";

function pt(deg: number, r: number): string {
  const a = (deg * Math.PI) / 180;
  return `${(C + r * Math.cos(a)).toFixed(1)} ${(C - r * Math.sin(a)).toFixed(1)}`;
}

/** Arc running clockwise on screen from `fromDeg` to `toDeg` (maths angles, y up). */
function arc(fromDeg: number, toDeg: number, r: number): string {
  const large = Math.abs(fromDeg - toDeg) > 180 ? 1 : 0;
  return `M${pt(fromDeg, r)}A${r} ${r} 0 ${large} 1 ${pt(toDeg, r)}`;
}

// The lettering sits between the two rules: once over the top, once under the foot.
const TOP_ARC = arc(196, -16, TEXT_R);
const BOTTOM_ARC = arc(-16, -164, TEXT_R);

function doc(body: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${VIEW} ${VIEW}" width="${VIEW}" height="${VIEW}">${body}</svg>`;
}

function baseBody(): string {
  return (
    `<circle cx="${C}" cy="${C}" r="61" fill="${PAPER}"/>` +
    `<circle cx="${C}" cy="${C}" r="${OUTER_R}" fill="none" stroke="${INK}" stroke-width="2.4"/>` +
    `<circle cx="${C}" cy="${C}" r="${INNER_R}" fill="none" stroke="${INK}" stroke-width="1.7"/>`
  );
}

function letteringBody(angle: number): string {
  const line = (id: string) =>
    `<text fill="${LETTER}" font-family="Georgia,'Times New Roman',serif" font-size="12" font-weight="500" letter-spacing="2.6" text-anchor="middle"><textPath xlink:href="#${id}" href="#${id}" startOffset="50%">${WORD}</textPath></text>`;
  return (
    `<defs><path id="tv-top" d="${TOP_ARC}"/><path id="tv-foot" d="${BOTTOM_ARC}"/></defs>` +
    `<g transform="rotate(${angle.toFixed(2)} ${C} ${C})">${line("tv-top")}${line("tv-foot")}</g>`
  );
}

// Ocean-and-land silhouette for the globe: orthographic view centred on the Atlantic
// (30° W, 12° N), built from Natural Earth 110m land geometry, simplified for 16 px.
const LAND =
  "M-7.2 36.3L-8.8 35.7L-7.8 35.4L-8.2 35.8L-5.3 36.6L-6.6 36.4ZM-23.5 -7.0L-21.7 -5.8L-23.3 -5.4L-24.6 -6.2L-23.6 -6.2L-23.8 -7.1ZM-26.0 -9.4L-24.6 -7.2L-25.8 -7.4L-26.8 -9.5L-28.1 -9.4L-26.3 -9.7ZM-10.3 -23.6L-10.8 -23.2L-9.6 -22.8L-10.0 -21.5L-12.2 -22.2L-10.0 -23.9ZM8.9 -24.3L8.4 -23.9L7.8 -24.0L7.9 -24.5L7.6 -25.0L8.3 -25.7L9.0 -24.7ZM8.7 -27.3L12.1 -24.1L10.0 -23.2L9.9 -25.2L8.2 -26.4L8.4 -27.3ZM3.9 -30.2L4.0 -30.0L4.4 -29.7L3.2 -29.0L1.5 -29.8L3.5 -30.2ZM27.3 -22.8L29.3 -21.2L25.1 -25.8L27.0 -23.0ZM33.3 -16.2L33.3 -15.4L31.3 -16.7L33.5 -13.7L33.1 -15.6L34.9 -11.5L34.6 -5.8L31.5 -12.0L29.2 -15.0L29.4 -13.8L28.4 -14.9L35.0 -4.5L35.8 -6.2L36.1 -1.0L34.0 10.4L30.7 17.7L25.4 23.8L22.9 24.5L23.9 18.7L23.6 15.9L25.1 12.2L24.6 8.9L23.2 6.7L23.4 3.6L23.0 3.0L21.6 3.5L20.7 2.4L13.8 4.4L8.4 -0.3L7.7 -6.5L8.9 -9.4L11.2 -11.8L11.0 -13.4L12.2 -15.4L14.1 -15.3L19.4 -17.2L19.9 -15.3L24.1 -13.9L24.3 -15.6L27.2 -15.2L28.5 -15.9L27.2 -19.1L25.1 -18.3L23.7 -19.7L24.6 -21.7L26.3 -21.8L23.5 -24.7L23.8 -22.9L22.2 -23.7L23.9 -20.8L22.4 -20.0L23.8 -17.8L17.7 -22.0L21.2 -19.4L20.6 -19.5L21.0 -18.1L16.6 -21.0L14.8 -20.0L13.9 -16.2L10.7 -16.0L9.5 -19.4L12.7 -19.9L12.7 -20.3L12.4 -21.4L10.5 -22.6L10.9 -22.8L11.6 -22.7L11.2 -23.3L13.6 -25.5L12.5 -27.1L15.2 -25.9L16.4 -26.5L15.6 -27.9L16.3 -27.9L15.2 -28.7L15.9 -29.4L14.1 -29.2L12.2 -31.2L14.6 -26.7L12.2 -28.2L11.2 -27.6L10.8 -28.1L10.0 -29.0L10.1 -32.9L13.4 -32.5L14.0 -31.9L13.1 -31.9L13.1 -31.8L15.0 -31.2L13.0 -32.9L14.2 -32.5L12.7 -34.0L13.7 -34.0L10.6 -35.0L14.6 -33.8L5.3 -36.6L13.2 -34.6L21.2 -30.4L27.9 -24.3L32.9 -16.9ZM-9.6 -35.7L-12.8 -34.6L-14.0 -33.2L-12.5 -32.6L-12.5 -32.5L-13.1 -32.2L-10.4 -33.4L-12.1 -31.8L-10.3 -32.1L-16.2 -30.0L-17.8 -28.4L-16.7 -27.0L-17.7 -25.1L-12.8 -29.7L-11.9 -29.5L-11.9 -27.6L-10.4 -28.3L-10.8 -26.5L-9.8 -24.3L-14.0 -23.9L-16.6 -22.4L-13.9 -23.3L-14.5 -21.8L-12.8 -22.0L-13.0 -21.6L-12.8 -21.4L-15.5 -20.4L-14.7 -21.3L-17.2 -20.7L-21.2 -17.6L-20.8 -18.7L-21.6 -16.7L-24.6 -14.8L-25.8 -11.0L-25.9 -14.2L-28.8 -15.0L-29.9 -14.5L-31.9 -10.0L-31.7 -8.1L-28.9 -9.4L-30.5 -6.1L-28.7 -5.1L-29.3 -2.5L-28.6 -0.8L-27.8 -1.1L-26.7 -0.2L-24.1 -2.2L-24.3 -0.0L-23.2 -1.9L-22.5 -0.7L-19.2 -0.3L-16.8 3.0L-13.4 4.5L-12.6 6.1L-12.6 6.6L-13.1 7.1L-11.8 8.1L-6.4 9.4L-3.4 11.1L-3.3 13.2L-5.4 15.6L-6.5 20.5L-10.2 21.9L-12.3 26.3L-14.6 25.8L-13.5 27.7L-16.0 28.5L-15.0 29.2L-15.7 30.1L-14.6 30.8L-14.3 32.6L-18.2 30.0L-20.3 26.3L-22.7 17.0L-25.8 14.3L-28.7 8.7L-28.7 5.5L-27.1 2.8L-27.3 -0.2L-27.8 -0.7L-28.5 0.3L-29.4 -0.8L-30.4 -4.3L-33.7 -9.3L-31.3 -18.5L-33.6 -12.8L-30.5 -20.5L-27.1 -25.0L-18.7 -31.9L-10.1 -35.6ZM-10.7 -34.4L-12.2 -33.0L-13.1 -33.6L-10.6 -34.5ZM-8.9 -33.4L-8.2 -33.4L-8.5 -33.1L-8.8 -32.9L-7.9 -32.5L-8.4 -31.5L-7.7 -30.7L-8.0 -30.5L-8.7 -30.1L-9.2 -30.7L-10.3 -29.0L-11.9 -30.5L-9.7 -31.2L-9.5 -32.3L-10.6 -32.8L-8.5 -33.5ZM-2.8 -35.2L-6.8 -34.0L-7.5 -34.3L-4.8 -35.3L-2.9 -35.2ZM0.2 -35.1L1.7 -34.7L1.1 -34.4L1.8 -32.8L1.0 -32.2L1.8 -31.6L0.8 -31.5L1.4 -31.5L1.7 -31.4L-2.6 -29.8L-4.7 -27.6L-6.1 -29.2L-5.8 -30.6L-4.5 -31.5L-5.4 -31.5L-4.5 -31.7L-5.1 -32.2L-4.4 -33.4L-5.5 -34.0L-0.4 -35.1Z";

function globeBody(scale: number): string {
  return (
    `<defs><clipPath id="tv-globe"><circle cx="${C}" cy="${C}" r="${GLOBE_R}"/></clipPath></defs>` +
    `<g transform="translate(${C} ${C}) scale(${scale.toFixed(4)}) translate(${-C} ${-C})">` +
    `<circle cx="${C}" cy="${C}" r="${GLOBE_R}" fill="none" stroke="${INK}" stroke-width="1.5"/>` +
    `<g clip-path="url(#tv-globe)">` +
    `<g transform="translate(${C} ${C}) scale(${LAND_SCALE.toFixed(4)})" fill="${INK}" stroke="${INK}" stroke-width="0.5" stroke-linejoin="round">` +
    `<path d="${LAND}"/>` +
    `</g></g></g>`
  );
}

export function sealSvg({ ringAngle = 0, globeScale = 1 } = {}): string {
  return doc(baseBody() + letteringBody(ringAngle) + globeBody(globeScale));
}

export function svgDataUri(svg: string): string {
  // base64 rather than percent-encoding: Chrome refuses the percent-encoded form of this
  // document as an image source, while the base64 form loads everywhere (and in Workers).
  const bytes = new TextEncoder().encode(svg);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return `data:image/svg+xml;base64,${btoa(binary)}`;
}

/** Layers the favicon animator draws frame by frame. */
export const FAVICON_LAYERS = {
  base: svgDataUri(doc(baseBody())),
  lettering: svgDataUri(doc(letteringBody(0))),
  globe: svgDataUri(doc(globeBody(1))),
};

/** Static icon for the server-rendered head, before the animator takes over. */
export const STATIC_FAVICON = svgDataUri(sealSvg({ ringAngle: 18 }));
