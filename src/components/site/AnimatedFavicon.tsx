import { useEffect } from "react";

import { FAVICON_LAYERS } from "@/features/brand/seal";

const SIZE = 64;
const FRAME_MS = 100;
const DEG_PER_SEC = 12;

function loadSvg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function iconLink(): HTMLLinkElement {
  const existing = document.querySelector<HTMLLinkElement>('link[rel~="icon"]');
  if (existing) return existing;
  const link = document.createElement("link");
  link.rel = "icon";
  document.head.append(link);
  return link;
}

/**
 * Puts the TERRAVISION-OS seal in the tab and keeps it alive: the lettering ring turns, the
 * globe breathes. Frames are drawn to a canvas and handed to the icon link, so it works where
 * animated SVG icons do not; the static SVG icon stays for reduced-motion and no-JS.
 */
export function AnimatedFavicon() {
  useEffect(() => {
    const link = iconLink();
    const canvas = document.createElement("canvas");
    canvas.width = SIZE;
    canvas.height = SIZE;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let disposed = false;
    let frame = 0;
    let last = 0;
    let layers: (HTMLImageElement | null)[] = [];
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

    const paint = (seconds: number) => {
      const [base, lettering, globe] = layers;
      if (!base || !lettering || !globe) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, SIZE, SIZE);
      ctx.setTransform(SIZE / 128, 0, 0, SIZE / 128, 0, 0);
      ctx.drawImage(base, 0, 0);

      ctx.save();
      ctx.translate(64, 64);
      ctx.rotate((seconds * DEG_PER_SEC * Math.PI) / 180);
      ctx.drawImage(lettering, -64, -64);
      ctx.restore();

      const breathe = 1 + 0.02 * Math.sin(seconds * 1.15);
      ctx.save();
      ctx.translate(64, 64);
      ctx.scale(breathe, breathe);
      ctx.drawImage(globe, -64, -64);
      ctx.restore();

      link.type = "image/png";
      link.href = canvas.toDataURL("image/png");
    };

    Promise.all(
      [FAVICON_LAYERS.base, FAVICON_LAYERS.lettering, FAVICON_LAYERS.globe].map(loadSvg),
    ).then((imgs) => {
      if (disposed) return;
      layers = imgs;
      if (reduce.matches) {
        paint(0);
        return;
      }

      const start = performance.now();
      const tick = (t: number) => {
        if (disposed) return;
        frame = requestAnimationFrame(tick);
        if (t - last < FRAME_MS || document.hidden) return;
        last = t;
        paint((t - start) / 1000);
      };
      frame = requestAnimationFrame(tick);
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
    };
  }, []);

  return null;
}
