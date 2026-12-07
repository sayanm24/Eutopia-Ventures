"use client";

import { useEffect, useId, useState, type CSSProperties, type ReactNode, type RefObject } from "react";

const BEZEL = 20; // px of rim that refracts
const SCALE = 48; // displacement strength
const BLUR = 10; // frost (px); lower = clearer glass, but busy type behind gets harder to read

/** Chromium-only: SVG filters inside backdrop-filter. Safari/Firefox keep the CSS fallback. */
function detectSupport() {
  const ua = navigator.userAgent;
  return /Chrome|Chromium|Edg\//.test(ua) && !/Firefox|FxiOS/.test(ua) && !/^((?!chrome|android).)*safari/i.test(ua);
}

/** Build a displacement map for a rounded pill (radius = h/2). */
function buildMap(w: number, h: number): string {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) return "";
  const img = ctx.createImageData(w, h);
  const d = img.data;
  const r = h / 2;
  const bezel = Math.min(BEZEL, r);
  const x0 = r;
  const x1 = Math.max(r, w - r);
  for (let y = 0; y < h; y++) {
    const py = y + 0.5;
    for (let x = 0; x < w; x++) {
      const px = x + 0.5;
      const cx = px < x0 ? x0 : px > x1 ? x1 : px;
      const dx = px - cx;
      const dy = py - r;
      const len = Math.hypot(dx, dy) || 1e-6;
      const depth = r - len; // distance in from the edge
      let nx = 0;
      let ny = 0;
      if (depth >= 0 && depth < bezel) {
        const t = depth / bezel;
        const mag = 1 - Math.pow(1 - Math.pow(1 - t, 4), 0.25); // convex squircle, 1 at rim, 0 at bezel end
        nx = (-dx / len) * mag; // inward
        ny = (-dy / len) * mag;
      }
      const i = (y * w + x) * 4;
      d[i] = 128 + nx * 127;
      d[i + 1] = 128 + ny * 127;
      d[i + 2] = 128;
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c.toDataURL("image/png");
}

/**
 * Real refractive glass for a pill-shaped element (Chromium only).
 * Returns `svg` (render once, anywhere), plus `style`/`className` to spread on the element.
 */
export function useLiquidGlass(ref: RefObject<HTMLElement | null>): {
  supported: boolean;
  className: string;
  style: CSSProperties | undefined;
  svg: ReactNode;
} {
  const id = "lg" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const [supported, setSupported] = useState(false);
  const [map, setMap] = useState<{ url: string; w: number; h: number } | null>(null);

  useEffect(() => {
    if (!detectSupport()) return;
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const run = () => {
      raf = 0;
      const w = Math.round(el.offsetWidth);
      const h = Math.round(el.offsetHeight);
      if (w < 2 || h < 2) return;
      const url = buildMap(w, h);
      if (!url) return;
      setMap({ url, w, h });
      setSupported(true);
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(run);
    };
    const ro = new ResizeObserver(schedule);
    ro.observe(el);
    schedule();
    return () => {
      ro.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, [ref]);

  const svg = map ? (
    <svg aria-hidden width="0" height="0" style={{ position: "absolute", pointerEvents: "none" }} focusable="false">
      <defs>
        <filter
          id={id}
          x="0"
          y="0"
          width={map.w}
          height={map.h}
          filterUnits="userSpaceOnUse"
          primitiveUnits="userSpaceOnUse"
          colorInterpolationFilters="sRGB"
        >
          <feImage href={map.url} x="0" y="0" width={map.w} height={map.h} preserveAspectRatio="none" result="map" />
          {/* frost first, then bend the frosted backdrop at the rim */}
          <feGaussianBlur in="SourceGraphic" stdDeviation={BLUR} edgeMode="duplicate" result="frost" />
          <feDisplacementMap in="frost" in2="map" scale={SCALE} xChannelSelector="R" yChannelSelector="G" result="disp" />
          <feColorMatrix in="disp" type="saturate" values="1.6" />
        </filter>
      </defs>
    </svg>
  ) : null;

  const style: CSSProperties | undefined =
    supported && map
      ? { backdropFilter: `url(#${id})`, WebkitBackdropFilter: `url(#${id})` }
      : undefined;

  return { supported: supported && !!map, className: supported && map ? "glass-live" : "", style, svg };
}
