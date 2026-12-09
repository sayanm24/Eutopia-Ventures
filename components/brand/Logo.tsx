"use client";

import { useId } from "react";

/**
 * EU monogram, redrawn as vector from the foil mockup.
 * Shapes are cut with masks (not background-coloured strokes), so it works on any background.
 * Swap these paths for the official SVG if one exists.
 */
export const E_PATH =
  "M0 0H118V28H36V56H104V84H36V92Q36 112 56 112H150V140H48Q0 140 0 92Z";
export const U_PATH =
  "M124 0H158V82A24 24 0 0 0 206 82Q206 24 240 0V82A58 58 0 0 1 124 82Z";
/** Thin cut that splits the leaf/crescent from the U body. */
export const LEAF_CUT = "M174 142Q236 126 236 2";

type MarkProps = {
  className?: string;
  title?: string;
  /** Play the moving sheen when an ancestor with `group` is hovered. */
  sheen?: boolean;
};

export function LogoMark({ className, title = "EUTOPIA VENTURES", sheen = true }: MarkProps) {
  const id = useId().replace(/:/g, "");
  const foil = `foil-${id}`;
  const shine = `shine-${id}`;
  const cutE = `cutE-${id}`;
  const cutU = `cutU-${id}`;
  const clip = `clip-${id}`;

  return (
    <svg
      viewBox="-2 -2 244 144"
      className={className}
      role="img"
      aria-label={title}
    >
      <defs>
        <linearGradient id={foil} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8A6A2F" />
          <stop offset="0.38" stopColor="#D4A94F" />
          <stop offset="0.55" stopColor="#F3D98E" />
          <stop offset="0.75" stopColor="#D4A94F" />
          <stop offset="1" stopColor="#8A6A2F" />
        </linearGradient>
        <linearGradient id={shine} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FFF4D6" stopOpacity="0" />
          <stop offset="0.5" stopColor="#FFF4D6" stopOpacity="0.75" />
          <stop offset="1" stopColor="#FFF4D6" stopOpacity="0" />
        </linearGradient>
        {/* E is cut by a 6-unit halo around the U */}
        <mask id={cutE} maskUnits="userSpaceOnUse" x="-2" y="-2" width="244" height="144">
          <rect x="-2" y="-2" width="244" height="144" fill="#fff" />
          <path d={U_PATH} fill="#000" stroke="#000" strokeWidth="12" strokeLinejoin="round" />
        </mask>
        <mask id={cutU} maskUnits="userSpaceOnUse" x="-2" y="-2" width="244" height="144">
          <rect x="-2" y="-2" width="244" height="144" fill="#fff" />
          <path d={LEAF_CUT} fill="none" stroke="#000" strokeWidth="5" strokeLinecap="round" />
        </mask>
        <clipPath id={clip}>
          <path d={E_PATH} />
          <path d={U_PATH} />
        </clipPath>
      </defs>

      <path d={E_PATH} fill={`url(#${foil})`} mask={`url(#${cutE})`} />
      <path d={U_PATH} fill={`url(#${foil})`} mask={`url(#${cutU})`} />

      {sheen && (
        <g clipPath={`url(#${clip})`} aria-hidden>
          <rect
            className="logo-sheen"
            x="-120"
            y="-10"
            width="90"
            height="170"
            fill={`url(#${shine})`}
          />
        </g>
      )}
    </svg>
  );
}

/** Monogram + "EUTOPIA" + wide-spaced "VENTURES", stacked (as in the brand mockup). */
export function LogoLockup({ className }: { className?: string }) {
  return (
    // Sized by font-size: the box is as wide as "EUTOPIA", so nothing spills past it and VENTURES centres under it.
    <div className={`group inline-flex w-max flex-col items-center ${className ?? ""}`}>
      <LogoMark className="w-[5.4em]" />
      <span className="text-foil foil-drift mt-[8%] font-display text-[1.9em] font-semibold leading-none tracking-[0.02em]">
        EUTOPIA
      </span>
      <span className="text-foil mt-[0.45em] font-sans text-[0.8em] font-medium leading-none tracking-[0.62em] pl-[0.62em]">
        VENTURES
      </span>
    </div>
  );
}
