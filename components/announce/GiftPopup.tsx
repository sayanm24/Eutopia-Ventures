"use client";

import { AnimatePresence, motion, useReducedMotion, type Transition } from "framer-motion";
import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { useIntroDone } from "@/components/intro/state";
import type { Announcement as A } from "@/lib/content-schema";
import { AnnounceActions } from "./TopBanner";

const KEY = "eutopia-announce-closed";
const SILK = [0.22, 1, 0.36, 1] as const;

function hash(s: string) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

const noop = () => () => {};
function readClosed(key: string) {
  try {
    return window.sessionStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

/** Black textured gift-wrap paper (fine weave + soft sheen), our own pattern. */
const PAPER = {
  backgroundColor: "#0b0b0c",
  backgroundImage: [
    "radial-gradient(120% 80% at 30% 0%, rgb(255 244 214 / 0.07), transparent 60%)",
    "repeating-linear-gradient(45deg, rgb(255 255 255 / 0.025) 0 2px, transparent 2px 6px)",
    "repeating-linear-gradient(-45deg, rgb(0 0 0 / 0.35) 0 1px, transparent 1px 5px)",
  ].join(","),
};

type Phase = "wrapped" | "opening" | "open";

/**
 * Wrapped gift modal. Timeline on unwrap: 0 s bow pops, 0.12 s tag drops + ribbons slide off,
 * 0.35 s paper splits left/right, 0.6 s content card rises in, ~1 s close button appears.
 * Can't be dismissed while wrapped; any click/tap (backdrop too) unwraps it.
 */
export function GiftPopup({ a, email }: { a: A; email: string }) {
  const reduced = useReducedMotion() ?? false;
  const key = `${KEY}-${hash(a.headline)}`;
  const stored = useSyncExternalStore(noop, () => readClosed(key), () => true);
  const [closed, setClosed] = useState(false);
  const [phase, setPhase] = useState<Phase>("wrapped");
  const introDone = useIntroDone(); // never on top of (or under) the loading screen
  const show = introDone && !stored && !closed;

  const dialogRef = useRef<HTMLDivElement>(null);
  const giftRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const hintId = useId();

  const unwrap = useCallback(() => {
    if (phase !== "wrapped") return;
    setPhase("opening");
    window.setTimeout(() => setPhase("open"), reduced ? 0 : 1000);
  }, [phase, reduced]);

  const close = useCallback(() => {
    try {
      window.sessionStorage.setItem(key, "1");
    } catch {
      /* storage blocked: it just returns next load */
    }
    setClosed(true);
  }, [key]);

  // scroll lock while shown
  useEffect(() => {
    if (!show) return;
    const { overflow } = document.body.style;
    const prev = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
      prev?.focus?.();
    };
  }, [show]);

  // focus: the gift while wrapped, the close button once open
  useEffect(() => {
    if (!show) return;
    if (phase === "wrapped") giftRef.current?.focus({ preventScroll: true });
    if (phase === "open") closeRef.current?.focus({ preventScroll: true });
  }, [show, phase]);

  // Esc (only once open) + focus trap
  useEffect(() => {
    if (!show) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        if (phase === "open") close();
        return;
      }
      if (e.key !== "Tab" || !dialogRef.current) return;
      const items = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'),
      ).filter((el) => !el.closest("[inert]"));
      if (!items.length) {
        e.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || !dialogRef.current.contains(active))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (active === last || !dialogRef.current.contains(active))) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [show, phase, close]);

  const t = (tr: Transition): Transition => (reduced ? { duration: 0 } : tr);
  const opening = phase !== "wrapped";

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="gift"
          className="fixed inset-0 z-[100] grid place-items-center p-4"
          onClick={unwrap}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={t({ duration: 0.3 })}
        >
          <div aria-hidden className="absolute inset-0 bg-black/70 backdrop-blur-md" />

          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={opening ? undefined : hintId}
            className="relative w-[min(92vw,27rem)]"
            initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.5, y: 40 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.92, y: 16 }}
            transition={t({ type: "spring", stiffness: 260, damping: 13, mass: 0.9 })}
          >
            {/* idle wiggle so it reads as "open me" */}
            <motion.div
              className="relative"
              animate={opening || reduced ? { rotate: 0 } : { rotate: [0, -2.5, 2.5, -1.5, 0] }}
              transition={
                opening || reduced ? { duration: 0.2 } : { duration: 0.7, repeat: Infinity, repeatDelay: 2.6, delay: 1.2, ease: "easeInOut" }
              }
            >
              {/* content card (sizes the box; hidden and inert until revealed) */}
              <motion.div
                inert={phase !== "open"}
                className="hairline relative flex min-h-[29rem] flex-col justify-center overflow-hidden rounded-3xl bg-surface p-7 sm:p-9"
                initial={false}
                animate={opening ? { opacity: 1, scale: 1, y: 0 } : { opacity: 0, scale: 0.94, y: 12 }}
                transition={t({ duration: 0.55, delay: 0.6, ease: SILK })}
              >
                <div aria-hidden className="pointer-events-none absolute -top-24 -right-20 size-72 rounded-full bg-gold/15 blur-3xl" />
                <p className="eyebrow relative">
                  <span className="text-gold">✦</span> For cinemas and venues
                </p>
                <h2 id={titleId} className="text-foil relative mt-4 font-display text-[clamp(1.8rem,6vw,2.5rem)] leading-[1.05] font-medium tracking-[-0.02em]">
                  {a.headline}
                </h2>
                <p className="relative mt-4 leading-relaxed text-muted">{a.body}</p>
                <AnnounceActions a={a} email={email} className="relative mt-7" />
              </motion.div>

              {/* close: only once unwrapped */}
              <AnimatePresence>
                {phase === "open" && (
                  <motion.button
                    ref={closeRef}
                    type="button"
                    aria-label="Close"
                    onClick={(e) => {
                      e.stopPropagation();
                      close();
                    }}
                    className="absolute top-3 right-3 grid size-10 place-items-center rounded-full border border-line bg-ink/70 text-cream transition-colors hover:border-gold/60 hover:text-gold-light focus-visible:outline-2 focus-visible:outline-gold"
                    initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={t({ type: "spring", stiffness: 380, damping: 20 })}
                  >
                    <span aria-hidden>✕</span>
                  </motion.button>
                )}
              </AnimatePresence>

              {/* the wrapping: a button so keyboard users can open it too */}
              {phase !== "open" && (
                <button
                  ref={giftRef}
                  type="button"
                  aria-label="Open the gift"
                  disabled={opening}
                  className="absolute inset-0 block cursor-pointer rounded-3xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold"
                  // the overlay's onClick does the unwrapping; this keeps keyboard Enter/Space working the same way
                >
                  <Wrapping opening={opening} reduced={reduced} hintId={hintId} t={t} />
                </button>
              )}
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Wrapping({
  opening,
  reduced,
  hintId,
  t,
}: {
  opening: boolean;
  reduced: boolean;
  hintId: string;
  t: (tr: Transition) => Transition;
}) {
  const RIBBON = "bg-foil shadow-[0_0_0_1px_rgb(0_0_0/0.25),0_6px_18px_-6px_rgb(0_0_0/0.8)]";
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 block">
      {/* paper: two halves that split apart */}
      {(["left", "right"] as const).map((side) => (
        <motion.span
          key={side}
          className={`absolute inset-y-0 block w-1/2 overflow-hidden shadow-[0_30px_60px_-20px_rgb(0_0_0/0.9)] ${
            side === "left" ? "left-0 rounded-l-3xl" : "right-0 rounded-r-3xl"
          }`}
          style={{ ...PAPER, transformOrigin: side === "left" ? "0% 100%" : "100% 100%" }}
          initial={false}
          animate={
            opening
              ? { x: side === "left" ? "-115%" : "115%", rotate: side === "left" ? -14 : 14, opacity: 0 }
              : { x: 0, rotate: 0, opacity: 1 }
          }
          transition={t({ duration: 0.6, delay: 0.35, ease: [0.55, 0, 0.3, 1] })}
        >
          {/* fold shading at the seam */}
          <span
            className={`absolute inset-y-0 block w-6 ${side === "left" ? "right-0 bg-gradient-to-l" : "left-0 bg-gradient-to-r"} from-black/50 to-transparent`}
          />
        </motion.span>
      ))}

      {/* vertical ribbon slides up and off */}
      <motion.span
        className={`absolute inset-y-0 left-1/2 block w-[11%] -translate-x-1/2 ${RIBBON}`}
        initial={false}
        animate={opening ? { y: "-130%", opacity: 0 } : { y: 0, opacity: 1 }}
        transition={t({ duration: 0.5, delay: 0.12, ease: [0.55, 0, 0.3, 1] })}
      />
      {/* horizontal ribbon slides right and off */}
      <motion.span
        className={`absolute inset-x-0 top-[38%] block h-[9%] ${RIBBON}`}
        style={{ backgroundSize: "100% 200%" }}
        initial={false}
        animate={opening ? { x: "130%", opacity: 0 } : { x: 0, opacity: 1 }}
        transition={t({ duration: 0.5, delay: 0.12, ease: [0.55, 0, 0.3, 1] })}
      />

      {/* bow: pops up, then away */}
      <motion.span
        className="absolute top-[42.5%] left-1/2 block w-[46%] -translate-x-1/2 -translate-y-1/2"
        initial={false}
        animate={opening ? { scale: [1, 1.25, 0], y: [0, -10, -60], rotate: [0, -6, 24], opacity: [1, 1, 0] } : { scale: 1, y: 0, rotate: 0, opacity: 1 }}
        transition={t({ duration: 0.45, times: [0, 0.35, 1], ease: "easeOut" })}
      >
        <Bow />
      </motion.span>

      {/* hanging tag with the EU mark */}
      <motion.span
        className="absolute top-[47%] left-[56%] block w-[26%]"
        style={{ transformOrigin: "10% 0%" }}
        initial={false}
        animate={opening ? { y: 80, rotate: 35, opacity: 0 } : { y: 0, rotate: 8, opacity: 1 }}
        transition={t({ duration: 0.5, delay: 0.12, ease: "easeIn" })}
      >
        <Tag />
      </motion.span>

      {/* hint */}
      <motion.span
        id={hintId}
        className="absolute inset-x-0 bottom-[7%] block text-center font-mono text-xs tracking-[0.2em] text-gold-light uppercase"
        initial={false}
        animate={opening ? { opacity: 0 } : reduced ? { opacity: 1 } : { opacity: [0.55, 1, 0.55] }}
        transition={opening || reduced ? { duration: 0.15 } : { duration: 2, repeat: Infinity, ease: "easeInOut" }}
      >
        Tap to open
      </motion.span>
    </span>
  );
}

/** Gold foil bow: two loops, two tails, a knot. */
function Bow() {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 200 120" className="block w-full overflow-visible drop-shadow-[0_8px_14px_rgb(0_0_0/0.7)]">
      <defs>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f3d98e" />
          <stop offset="0.45" stopColor="#d4a94f" />
          <stop offset="0.7" stopColor="#8a6a2f" />
          <stop offset="1" stopColor="#e9c878" />
        </linearGradient>
      </defs>
      <g fill={`url(#g${id})`} stroke="#5c4417" strokeWidth="1.2" strokeLinejoin="round">
        <path d="M92 62 L70 118 L82 110 L90 120 L100 66 Z" />
        <path d="M108 62 L130 118 L118 110 L110 120 L100 66 Z" />
        <path d="M98 58 C70 18 18 8 14 38 C10 66 60 74 98 64 Z" />
        <path d="M102 58 C130 18 182 8 186 38 C190 66 140 74 102 64 Z" />
        <rect x="86" y="48" width="28" height="24" rx="8" />
      </g>
      <g fill="none" stroke="#fff6dc" strokeOpacity="0.45" strokeWidth="2" strokeLinecap="round">
        <path d="M84 50 C62 28 34 22 28 36" />
        <path d="M116 50 C138 28 166 22 172 36" />
      </g>
    </svg>
  );
}

/** Black card tag on a gold string, "EU" in foil. */
function Tag() {
  return (
    <span className="relative block">
      <span className="mx-auto block h-5 w-px bg-gold-light/80" />
      <span className="hairline block rounded-lg bg-ink px-2 pt-3 pb-2 text-center shadow-[0_10px_24px_-8px_rgb(0_0_0/0.9)]">
        <span className="absolute top-1.5 left-1/2 block size-1.5 -translate-x-1/2 rounded-full bg-gold-light/80" />
        <span className="text-foil block font-display text-2xl leading-none font-semibold tracking-[0.04em]">EU</span>
      </span>
    </span>
  );
}
