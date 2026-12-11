"use client";

import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import backdrop from "@/public/media/bg/studio-night.jpg";
import { sideDent } from "./edge";

const W = 40; // room left of the pane for the bulge: deeper than the sidebar's deepest dent (28px)
const R = 28; // the pane's corner radius (1.75rem)
const OVER = 80; // the glass runs this far past the top and bottom of the viewport

/* The water lens along the edges. Like the rim of a drop of water, it MAGNIFIES what is behind it: each point
   in the band shows the photo from a little further in, d = D * (1 - t)², t = 0 at the edge, 1 at the band's
   end. Sampling rate 1 - 2D/B at the edge: about 2.9x left/right, 3x top/bottom, easing to 1x. Keep BH and BV
   in step with --bh / --bv in globals.css. BV stays under OVER, so mid-scroll the top band is off screen. */
const BH = 110;
const BV = 72;
const DH = 36;
const DV = 24;
const S = 80; // displacement scale: a map value of 0..255 moves -S/2..+S/2 px
const lensStops = (d: number, channel: "r" | "g") =>
  [0, 0.2, 0.4, 0.6, 0.8, 1]
    .map((t) => {
      const v = Math.round(128 + (127 * d * (1 - t) ** 2) / (S / 2));
      return `<stop offset="${t}" stop-color="rgb(${channel === "r" ? v : 128},${channel === "g" ? v : 128},128)"/>`;
    })
    .join("");
const svgUrl = (w: number, h: number, body: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="rgb(128,128,128)"/>${body}</svg>`)}`;
/** x map (red): left band pulls from the right, right band from the left. The bulge (x < W) is all edge. */
const lensX = (w: number, h: number) =>
  svgUrl(
    w,
    h,
    `<defs><linearGradient id="l" gradientUnits="userSpaceOnUse" x1="${W}" x2="${W + BH}" y1="0" y2="0">${lensStops(DH, "r")}</linearGradient>` +
      `<linearGradient id="r" gradientUnits="userSpaceOnUse" x1="${w}" x2="${w - BH}" y1="0" y2="0">${lensStops(-DH, "r")}</linearGradient></defs>` +
      `<rect width="${W + BH}" height="${h}" fill="url(#l)"/><rect x="${w - BH}" width="${BH}" height="${h}" fill="url(#r)"/>`
  );
/** y map (green): top band pulls from below, bottom band from above. */
const lensY = (w: number, h: number) =>
  svgUrl(
    w,
    h,
    `<defs><linearGradient id="t" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2="${BV}">${lensStops(DV, "g")}</linearGradient>` +
      `<linearGradient id="b" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${h}" y2="${h - BV}">${lensStops(-DV, "g")}</linearGradient></defs>` +
      `<rect width="${w}" height="${BV}" fill="url(#t)"/><rect y="${h - BV}" width="${w}" height="${BV}" fill="url(#b)"/>`
  );

/**
 * The main screen's glass on desktop: one piece, so the bulge into the sidebar's dent is the same glass
 * as the pane, with no seam or colour step. (Two layers cannot match: each blurs only the photo under itself.)
 *
 * It is a viewport-tall layer, sticky inside the pane: pinned to the screen while you scroll, and
 * stopped by the pane's own top and bottom, so the rounded corners show only where the pane really ends.
 * Sticky runs on the compositor, so the edges never lag the scroll. Phones keep the CSS pane (globals.css).
 */
export function PaneGlass() {
  const glass = useRef<HTMLDivElement>(null);
  const w = useMotionValue(0);
  const h = useMotionValue(0);
  const top = useMotionValue(0);
  // the water's photo copy: the viewport's photo, shifted so it lines up with the real backdrop behind the pane
  const photoX = useMotionValue(0);
  const photoY = useMotionValue(0);
  const photoW = useMotionValue(0);
  const photoH = useMotionValue(0);
  const [box, setBox] = useState({ w: 0, h: 0 }); // the lens maps are drawn to the layer's size
  const shineX = useMotionValue(50); // background-position %, 0-100, from the pointer's x
  const shineSpring = useSpring(shineX, { stiffness: 60, damping: 20, mass: 0.6 });
  const shine = useTransform(shineSpring, (v) => `${v}%`);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return; // stays at the static position
    const move = (e: PointerEvent) => shineX.set((e.clientX / window.innerWidth) * 100);
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [shineX]);

  useEffect(() => {
    const el = glass.current;
    if (!el) return;
    let raf = 0;
    const sync = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      w.set(r.width);
      h.set(r.height);
      top.set(r.top);
      photoX.set(-r.left);
      photoY.set(-r.top);
      photoW.set(document.documentElement.clientWidth); // the fixed backdrop's box: the viewport, no scrollbar
      photoH.set(document.documentElement.clientHeight);
      const bw = Math.round(r.width);
      const bh = Math.round(r.height);
      setBox((b) => (b.w === bw && b.h === bh ? b : { w: bw, h: bh }));
    };
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(sync);
    };
    const ro = new ResizeObserver(queue); // also follows the pane sliding aside when the sidebar opens
    ro.observe(el);
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    sync();
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
    };
  }, [w, h, top, photoX, photoY, photoW, photoH]);

  /**
   * Every value the outline uses, read on every run: useTransform(() => ...) only follows the motion
   * values read on its first run, so none may hide behind an early return.
   */
  const geo = () => ({ ww: w.get(), hh: h.get(), y: sideDent.y.get() - top.get(), s: sideDent.s.get(), d: sideDent.depth.get() });

  /** The pane's left edge, bottom to top, with the bulge (x = W is the straight edge). */
  const leftEdge = ({ hh, y: dentY, s, d }: ReturnType<typeof geo>) => {
    if (d < 0.25 || hh < 2 * (R + s)) return `V${R}`;
    // Keep clear of the rounded corners. The sidebar's corners are smaller (22px), so at the very top or
    // bottom of the page its dent can sit up to 6px closer to the end: shift the bulge, never drop it.
    const y = Math.max(R + s, Math.min(hh - R - s, dentY));
    return (
      `V${y + s}` +
      `C${W} ${y + 0.45 * s} ${W - d} ${y + 0.45 * s} ${W - d} ${y}` +
      `C${W - d} ${y - 0.45 * s} ${W} ${y - 0.45 * s} ${W} ${y - s}` +
      `V${R}`
    );
  };
  const arc = (x: number, y: number) => `A${R} ${R} 0 0 1 ${x} ${y}`;

  const clip = useTransform(() => {
    const g = geo();
    const { ww, hh } = g;
    if (!ww || !hh) return `inset(0 0 0 ${W}px round ${R}px)`;
    return `path("M${W} ${hh - R}${leftEdge(g)}${arc(W + R, 0)}H${ww - R}${arc(ww, R)}V${hh - R}${arc(ww - R, hh)}H${W + R}${arc(W, hh - R)}Z")`;
  });
  // Rim, as the pane's inset light had it: bright along the left and top, faint on the right and bottom.
  const rimLit = useTransform(() => {
    const g = geo();
    return g.ww ? `M${W} ${g.hh - R}${leftEdge(g)}${arc(W + R, 0)}H${g.ww - R}` : "";
  });
  const rimDim = useTransform(() => {
    const { ww, hh } = geo();
    return ww ? `M${ww - R} 0${arc(ww, R)}V${hh - R}${arc(ww - R, hh)}H${W + R}${arc(W, hh - R)}` : "";
  });

  return (
    <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 -z-10 max-lg:hidden" style={{ left: -W }}>
      {/* Stack, bottom to top: water, frost, tint + light, rim. Siblings, not nested: a clipped, masked or filtered
          parent would hide the photo from the frost's backdrop-filter.
          Water: along the edges the photo is seen as through the rim of a water drop: magnified toward the edge,
          a little jumbled, a faint colour fringe. It is a copy of the backdrop photo, shifted to line up with the
          real one (no position: fixed: GPU Chrome can lift a fixed layer out of its clipped parent), bent by the
          SVG filter #pane-water. Static, so it renders once and again only when the pane moves or resizes.
          The frost (.pane-blur steps) covers only the middle, so the text keeps a calm frosted ground. */}
      <div ref={glass} className="pane-glass-stack" style={{ top: -OVER, height: `min(calc(100vh + ${2 * OVER}px), 100%)` }}>
      {box.w > 0 && (
        <svg className="absolute size-0" aria-hidden focusable="false">
          <filter id="pane-water" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
            {/* the lens: x in red, y in green */}
            <feImage href={lensX(box.w, box.h)} x="0" y="0" width={box.w} height={box.h} preserveAspectRatio="none" result="mx" />
            <feImage href={lensY(box.w, box.h)} x="0" y="0" width={box.w} height={box.h} preserveAspectRatio="none" result="my" />
            <feColorMatrix in="mx" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0 1" result="rx" />
            <feColorMatrix in="my" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 0 1" result="gy" />
            <feComposite in="rx" in2="gy" operator="arithmetic" k2="1" k3="1" result="lens" />
            {/* the jumble: two ripple fields of different grain, opaque */}
            <feTurbulence type="fractalNoise" baseFrequency="0.014 0.024" numOctaves="2" seed="3" result="a" />
            <feTurbulence type="fractalNoise" baseFrequency="0.04 0.03" numOctaves="1" seed="11" result="b" />
            <feComposite in="a" in2="b" operator="arithmetic" k2="0.7" k3="0.3" />
            <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0 1" result="noise" />
            {/* lens + ripples (noise is centred on 0.5): about +-9px of wobble on top of the magnification */}
            <feComposite in="lens" in2="noise" operator="arithmetic" k2="1" k3="0.22" k4="-0.11" result="map" />
            {/* colour fringe: red bends a little further than green and blue */}
            <feDisplacementMap in="SourceGraphic" in2="map" scale={S} xChannelSelector="R" yChannelSelector="G" result="dr" />
            <feDisplacementMap in="SourceGraphic" in2="map" scale={S * 0.92} xChannelSelector="R" yChannelSelector="G" result="dgb" />
            <feColorMatrix in="dr" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
            <feColorMatrix in="dgb" values="0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0" result="gb" />
            <feComposite in="r" in2="gb" operator="arithmetic" k2="1" k3="1" />
            <feGaussianBlur stdDeviation="0.4" />
          </filter>
        </svg>
      )}
      <motion.div className="pane-water absolute inset-0" style={{ clipPath: clip }}>
        <motion.div className="pane-water-photo" style={{ x: photoX, y: photoY, width: photoW, height: photoH }}>
          <Image src={backdrop} alt="" fill loading="eager" sizes="100vw" quality={70} className="object-cover object-[50%_42%]" />
        </motion.div>
      </motion.div>
      {/* the frost, stepped in from the water band (globals.css .pane-blur): inside the bulge-free middle only */}
      <div className="pane-blur pane-blur-1" />
      <div className="pane-blur pane-blur-2" />
      <div className="pane-blur pane-blur-3" />
      <div className="pane-blur pane-blur-4" />
      <motion.div className="absolute inset-0" style={{ clipPath: clip }}>
        <div className="pane-glass-fill absolute inset-0" />
        <div className="absolute inset-y-0 right-0 rounded-[1.75rem] shadow-[inset_0_14px_18px_-12px_rgb(255_244_214/0.2),inset_0_-10px_18px_-12px_rgb(212_169_79/0.14)]" style={{ left: W }} />
        {/* the card's warm light band, slid by the mouse */}
        <motion.div
          className="pane-shine absolute inset-y-0 right-0"
          style={{
            left: W,
            backgroundImage: "linear-gradient(110deg, transparent 38%, rgb(255 244 214 / 0.09) 50%, transparent 62%)",
            backgroundSize: "260% 100%",
            backgroundPositionX: shine,
          }}
        />
      </motion.div>
      {/* stroke 2px on the clip line: the outer half is clipped, leaving a 1px rim inside, like the inset shadow.
          On top of the water, so the edge reads as a thick wet lip. */}
      <motion.div className="absolute inset-0" style={{ clipPath: clip }}>
        <svg className="size-full" fill="none">
          <motion.path d={rimLit} stroke="rgb(255 250 235 / 0.38)" strokeWidth="2" />
          <motion.path d={rimDim} stroke="rgb(255 255 255 / 0.08)" strokeWidth="2" />
        </svg>
      </motion.div>
      </div>
    </div>
  );
}
