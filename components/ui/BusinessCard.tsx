"use client";

import { motion, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { useId, useRef, useState, type ComponentType, type PointerEvent, type ReactNode } from "react";
import { E_PATH, LEAF_CUT, LogoMark, U_PATH } from "@/components/brand/Logo";
import { QrGold } from "@/components/ui/QrTicket";
import { cardMorse, cardQrUrl, type Founder } from "@/content/site";

const T = 9; // card thickness (px)
const EDGE = "linear-gradient(90deg, #0c0c0d, #2a2a2a 50%, #0c0c0d)";
const SWIPE_PX = 40; // distance that counts as a swipe
const FLICK = 0.45; // px/ms: a fast short flick also flips
const FOLLOW = 0.22; // degrees of turn per px while dragging
const FOLLOW_MAX = 38;

/**
 * The company card as a real 3D slab: tilts with the mouse, flips on click, tap, Enter or Space,
 * or a horizontal swipe on touch (follows the finger a little; vertical scroll still works).
 * The back shows names only; phone numbers are Morse marks and there are no emails.
 */
export function BusinessCard({ founders }: { founders: Founder[] }) {
  const [turns, setTurns] = useState(0);
  const reduced = useReducedMotion();
  const back = ((turns % 2) + 2) % 2 === 1;
  const drag = useRef<{ id: number; x: number; y: number; t: number; on: boolean } | null>(null);
  const swallowUntil = useRef(0);

  const turn = useSpring(0, { stiffness: 70, damping: 15, mass: 1 });
  const tx = useSpring(0, { stiffness: 140, damping: 18 });
  const ty = useSpring(0, { stiffness: 140, damping: 18 });

  const rotateY = useTransform(() => turn.get() - 10 + ty.get());
  const rotateX = useTransform(() => 9 + tx.get());
  const edgeOn = (deg: number) => Math.abs(Math.sin((deg * Math.PI) / 180));
  const z = useTransform(() => edgeOn(turn.get()) * 70); // lifts off the table while turning
  const shadowX = useTransform(() => 1 - edgeOn(rotateY.get()) * 0.75);
  const shine = useTransform(() => `${50 + ty.get() * 3 + Math.sin((turn.get() * Math.PI) / 180) * 60 - tx.get() * 2}%`);

  const flip = (dir: 1 | -1 = 1) => {
    const next = turns + dir;
    setTurns(next);
    if (reduced) turn.jump(next * 180);
    else turn.set(next * 180);
  };

  const endDrag = (e: PointerEvent, cancelled: boolean) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    const dx = e.clientX - d.x;
    const v = Math.abs(dx) / Math.max(1, e.timeStamp - d.t);
    // the click that may follow a drag must not flip again
    if (d.on) swallowUntil.current = e.timeStamp + 500;
    if (!cancelled && d.on && (Math.abs(dx) >= SWIPE_PX || (Math.abs(dx) >= 12 && v >= FLICK))) flip(dx > 0 ? 1 : -1);
    else turn.set(turns * 180); // snap back
  };

  return (
    <div className="mx-auto w-full max-w-[38rem]">
      <button
        type="button"
        onClick={(e) => {
          if (e.timeStamp < swallowUntil.current) return;
          flip();
        }}
        onPointerDown={(e) => {
          if (e.pointerType === "mouse") return;
          drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, on: false };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (d && d.id === e.pointerId) {
            const dx = e.clientX - d.x;
            const dy = e.clientY - d.y;
            if (!d.on && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) d.on = true;
            if (d.on && !reduced) {
              const lean = Math.max(-FOLLOW_MAX, Math.min(FOLLOW_MAX, dx * FOLLOW));
              turn.set(turns * 180 + lean);
            }
            return;
          }
          if (e.pointerType !== "mouse" || reduced) return;
          const r = e.currentTarget.getBoundingClientRect();
          ty.set(((e.clientX - r.left) / r.width - 0.5) * 30);
          tx.set(-((e.clientY - r.top) / r.height - 0.5) * 22);
        }}
        onPointerUp={(e) => endDrag(e, false)}
        onPointerCancel={(e) => endDrag(e, true)}
        onPointerLeave={() => {
          tx.set(0);
          ty.set(0);
        }}
        aria-label={
          back
            ? `EUTOPIA VENTURES business card, back: ${founders.map((f) => f.name).join(" and ")}. Flip to the front.`
            : "EUTOPIA VENTURES business card, front. Flip to the back."
        }
        className="@container relative block w-full cursor-pointer rounded-3xl px-[4%] py-[9%] select-none focus-visible:outline-2 focus-visible:outline-gold"
        style={{ perspective: 1300, touchAction: "pan-y" }}
      >
        {/* warm light behind, so a black card reads on a black page */}
        <span aria-hidden className="absolute inset-[4%] block rounded-full bg-gold/[0.16] blur-3xl" />
        <motion.span
          aria-hidden
          style={{ scaleX: shadowX }}
          className="absolute inset-x-[10%] bottom-[4%] block h-[16%] rounded-[50%] bg-black/80 blur-2xl"
        />
        <motion.span
          aria-hidden
          className="relative block aspect-[1.75] w-full"
          style={{ rotateX, rotateY, z, rotateZ: -2, transformStyle: "preserve-3d", "--shine": shine } as never}
        >
          {/* edges */}
          <span className="absolute inset-x-0 top-0 block" style={{ height: T, background: EDGE, transform: `translateY(-50%) rotateX(90deg)` }} />
          <span className="absolute inset-x-0 bottom-0 block" style={{ height: T, background: EDGE, transform: `translateY(50%) rotateX(90deg)` }} />
          <span className="absolute inset-y-0 left-0 block" style={{ width: T, background: "#242424", transform: `translateX(-50%) rotateY(90deg)` }} />
          <span className="absolute inset-y-0 right-0 block" style={{ width: T, background: "#242424", transform: `translateX(50%) rotateY(90deg)` }} />

          {/* front */}
          <Face transform={`translateZ(${T / 2}px)`}>
            <CardFront />
          </Face>

          {/* back */}
          <Face transform={`rotateY(180deg) translateZ(${T / 2}px)`}>
            <CardBack founders={founders} />
          </Face>
        </motion.span>
      </button>
      <p className="mt-1 flex items-center justify-center gap-2 text-sm text-muted" aria-hidden>
        <svg viewBox="0 0 24 24" className="size-4 text-gold" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 12a8 8 0 0113.7-5.600L20 8.500M20 4v4.500h-4.500M20 12a8 8 0 01-13.7 5.600L4 15.500M4 20v-4.500h4.500" />
        </svg>
        {back ? "Flip to the front" : "Flip to the back"}
      </p>
    </div>
  );
}

/** Front artwork. Shared with the loading screen (components/intro). */
export function CardFront() {
  return (
    <span className="absolute inset-0 flex flex-col items-center justify-center">
      <LogoMark className="w-[27%] drop-shadow-[0_1px_0_rgb(0_0_0/0.8)]" title="" />
      <span className="biz-foil mt-[3cqw] text-[6.4cqw] leading-none font-black tracking-[0.03em]">EUTOPIA</span>
      <span className="biz-foil mt-[1.5cqw] pl-[0.34em] text-[3.1cqw] leading-none font-light tracking-[0.34em]">VENTURES</span>
    </span>
  );
}

/** Back artwork. The loading screen passes its own `morse`, which keys the marks in one by one. */
export function CardBack({ founders, morse: Marks = Morse }: { founders: Founder[]; morse?: ComponentType<{ code: string }> }) {
  return (
    <>
      <Deboss className="absolute top-1/2 left-[6%] w-[43%] -translate-y-1/2" />
      <span className="absolute inset-y-[9%] right-[6%] flex w-[42%] flex-col items-end justify-between">
        {founders.map((f) => (
          <span key={f.id} className="flex w-full flex-col items-end">
            <span className="biz-foil text-[4.1cqw] leading-tight font-medium">{f.name}</span>
            <Marks code={cardMorse[f.id]} />
          </span>
        ))}
        <QrGold value={cardQrUrl} className="card-qr w-[34%]" />
      </span>
    </>
  );
}

function Face({ transform, children }: { transform: string; children: ReactNode }) {
  return (
    <span className="biz-paper absolute inset-0 block overflow-hidden" style={{ transform, backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" }}>
      {children}
      {/* light sweeping over the paper as the angle changes */}
      <span
        className="absolute inset-0 block"
        style={{
          backgroundImage: "linear-gradient(110deg, transparent 38%, rgb(255 244 214 / 0.13) 50%, transparent 62%)",
          backgroundSize: "260% 100%",
          backgroundPosition: "var(--shine, 50%) 50%",
        }}
      />
    </span>
  );
}

/** Monogram pressed into the paper: dark upper-left wall, lit lower-right lip. */
function Deboss({ className }: { className: string }) {
  const id = useId().replace(/:/g, "");
  const mark = (
    <>
      <path d={E_PATH} mask={`url(#e${id})`} />
      <path d={U_PATH} mask={`url(#u${id})`} />
    </>
  );
  return (
    <svg viewBox="-6 -6 252 152" className={className}>
      <defs>
        <mask id={`e${id}`} maskUnits="userSpaceOnUse" x="-6" y="-6" width="252" height="152">
          <rect x="-6" y="-6" width="252" height="152" fill="#fff" />
          <path d={U_PATH} stroke="#000" strokeWidth="12" strokeLinejoin="round" />
        </mask>
        <mask id={`u${id}`} maskUnits="userSpaceOnUse" x="-6" y="-6" width="252" height="152">
          <rect x="-6" y="-6" width="252" height="152" fill="#fff" />
          <path d={LEAF_CUT} fill="none" stroke="#000" strokeWidth="5" strokeLinecap="round" />
        </mask>
      </defs>
      <g fill="#8d8e8a" opacity="0.45" transform="translate(1.4 1.6)">{mark}</g>
      <g fill="#050505" transform="translate(-1.2 -1.4)">{mark}</g>
      <g fill="#131414">{mark}</g>
    </svg>
  );
}

/** Morse layout: dot = 1 unit, dash = 3, gap 1, digit gap 3. Two right-aligned rows of five digits, `W` units wide. */
export function morseRows(code: string) {
  const digits = code.split(" ");
  const rows = [digits.slice(0, 5), digits.slice(5)].map((row) => {
    let x = 0;
    const marks: { x: number; w: number }[] = [];
    for (const digit of row) {
      for (const c of digit) {
        const w = c === "-" ? 3 : 1;
        marks.push({ x, w });
        x += w + 1;
      }
      x += 2;
    }
    return { marks, width: x - 3 };
  });
  // as wide as the longest row, so its first marks are never cut off (five digits can take 107 units)
  return { rows, W: Math.max(...rows.map((r) => r.width)) };
}

/** Morse as foil marks. */
function Morse({ code }: { code: string }) {
  const id = useId().replace(/:/g, "");
  if (!code) return null;
  const { rows, W } = morseRows(code);
  return (
    <svg viewBox={`0 0 ${W} 6.5`} className="mt-[1.4cqw] w-full">
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={W} y2="0">
        <stop offset="0" stopColor="#b98d3c" />
        <stop offset="0.5" stopColor="#f3d98e" />
        <stop offset="1" stopColor="#c99b45" />
      </linearGradient>
      <g fill={`url(#${id})`}>
        {rows.flatMap((r, y) => r.marks.map((m) => <rect key={`${y}-${m.x}`} x={W - r.width + m.x} y={y * 4 + 0.5} width={m.w} height={1} rx={0.5} />))}
      </g>
    </svg>
  );
}
