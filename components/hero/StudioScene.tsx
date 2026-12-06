"use client";

import { useRef } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { E_PATH, U_PATH } from "@/components/brand/Logo";
import "./hero-scene.css";

/* Palette: night studio, warm lamp, gold accents */
const C = {
  wallTop: "#1d1714",
  wallBottom: "#110e0c",
  wood: "#3a2d24",
  woodLight: "#4b3a2d",
  deskFront: "#1a1512",
  frame: "#2b221c",
  curtain: "#4a2619",
  curtainFold: "#3a1d13",
  gold: "#D4A94F",
  goldDeep: "#8A6A2F",
  goldLight: "#F3D98E",
  cream: "#EDE6D6",
  skinS: "#a8714b",
  skinSShade: "#7d5236",
  skinD: "#94603f",
  skinDShade: "#6e4530",
  hair: "#18110e",
  hoodie: "#2c4537",
  hoodieShade: "#1f3328",
  hoodLining: "#7a4b22",
  sweater: "#6a3626",
  sweaterShade: "#4d261b",
  chair: "#231b17",
};

const code: { indent: number; parts: [string, string][] }[] = [
  { indent: 0, parts: [["// eutopia.studio", "#7d776c"]] },
  { indent: 0, parts: [["export function ", "#d98b7a"], ["Ship", C.goldLight], ["() {", C.cream]] },
  { indent: 1, parts: [["const ", "#d98b7a"], ["idea ", C.cream], ["= ", "#9c9488"], ["useIdea", "#8fb39a"], ["();", C.cream]] },
  { indent: 1, parts: [["return ", "#d98b7a"], ["(", C.cream]] },
  { indent: 2, parts: [["<", "#9c9488"], ["Product", C.gold]] },
  { indent: 3, parts: [["design", "#8fb39a"], ["={idea}", C.cream]] },
  { indent: 3, parts: [["code", "#8fb39a"], ['="real"', C.goldLight]] },
  { indent: 2, parts: [["/>", "#9c9488"]] },
  { indent: 1, parts: [[");", C.cream]] },
  { indent: 0, parts: [["}", C.cream]] },
];

const dust = [
  [330, 470, 1.6, 13, 0, 18],
  [362, 500, 1.1, 16, -4, -12],
  [395, 455, 1.8, 11, -7, 24],
  [420, 490, 1.2, 15, -2, 10],
  [350, 430, 1, 17, -9, -20],
  [455, 480, 1.4, 12, -5, 16],
  [380, 510, 0.9, 14, -11, 8],
  [300, 495, 1.3, 18, -6, 22],
  [610, 300, 1, 19, -3, -14],
  [880, 330, 1.2, 16, -8, 12],
  [980, 420, 1, 20, -12, -18],
  [210, 300, 1.1, 21, -5, 15],
  [520, 360, 0.9, 15, -10, -10],
  [1050, 300, 1.3, 18, -14, 20],
] as const;

const stars = [
  [110, 120], [150, 150], [185, 110], [235, 175], [300, 120], [125, 200], [280, 205], [210, 135],
] as const;

export function StudioScene({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 60, damping: 18 });
  const sy = useSpring(my, { stiffness: 60, damping: 18 });
  const backX = useTransform(sx, (v) => v * -6);
  const backY = useTransform(sy, (v) => v * -4);
  const midX = useTransform(sx, (v) => v * -2);
  const frontX = useTransform(sx, (v) => v * 8);
  const frontY = useTransform(sy, (v) => v * 4);

  function onMove(e: React.PointerEvent) {
    if (reduce || e.pointerType !== "mouse" || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    mx.set(((e.clientX - r.left) / r.width - 0.5) * 2);
    my.set(((e.clientY - r.top) / r.height - 0.5) * 2);
  }
  function onLeave() {
    mx.set(0);
    my.set(0);
  }

  return (
    <div ref={ref} onPointerMove={onMove} onPointerLeave={onLeave} className={className}>
      <svg
        viewBox="0 0 1200 720"
        preserveAspectRatio="xMidYMid slice"
        className="scene block h-full w-full"
        role="img"
        aria-label="Illustration: Sayan and Debanjan, seen from behind, working side by side at a desk in a night-time studio. The monitor shows code; the EUTOPIA VENTURES logo hangs on the wall."
      >
        <defs>
          <linearGradient id="sc-wall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={C.wallTop} />
            <stop offset="1" stopColor={C.wallBottom} />
          </linearGradient>
          <linearGradient id="sc-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0c1526" />
            <stop offset="1" stopColor="#1b2840" />
          </linearGradient>
          <radialGradient id="sc-moon" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#f6ead0" stopOpacity="0.35" />
            <stop offset="1" stopColor="#f6ead0" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="sc-foil" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={C.goldDeep} />
            <stop offset="0.4" stopColor={C.gold} />
            <stop offset="0.55" stopColor={C.goldLight} />
            <stop offset="1" stopColor={C.goldDeep} />
          </linearGradient>
          <linearGradient id="sc-cone" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffd88a" stopOpacity="0.32" />
            <stop offset="1" stopColor="#ffd88a" stopOpacity="0.02" />
          </linearGradient>
          <radialGradient id="sc-lamp" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#ffd88a" stopOpacity="0.55" />
            <stop offset="0.4" stopColor="#f0b860" stopOpacity="0.18" />
            <stop offset="1" stopColor="#f0b860" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="sc-screenglow" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#c9d4ff" stopOpacity="0.16" />
            <stop offset="1" stopColor="#c9d4ff" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="sc-picture" cx="0.5" cy="0" r="1">
            <stop offset="0" stopColor="#ffe2a0" stopOpacity="0.28" />
            <stop offset="1" stopColor="#ffe2a0" stopOpacity="0" />
          </radialGradient>
          {/* Hair with a faded (skin-toned) lower edge: Sayan has a fade cut */}
          <radialGradient id="sc-hair-s" cx="0.5" cy="0.28" r="0.78">
            <stop offset="0" stopColor="#2a1d17" />
            <stop offset="0.62" stopColor={C.hair} />
            <stop offset="0.84" stopColor="#3b291f" />
            <stop offset="1" stopColor={C.skinS} />
          </radialGradient>
          <radialGradient id="sc-hair-d" cx="0.5" cy="0.25" r="0.8">
            <stop offset="0" stopColor="#231914" />
            <stop offset="0.7" stopColor={C.hair} />
            <stop offset="0.92" stopColor="#3d2a1f" />
            <stop offset="1" stopColor={C.skinD} />
          </radialGradient>
          <linearGradient id="sc-hoodie" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor={C.hoodieShade} />
            <stop offset="0.35" stopColor={C.hoodie} />
            <stop offset="1" stopColor={C.hoodieShade} />
          </linearGradient>
          <linearGradient id="sc-sweater" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor={C.sweaterShade} />
            <stop offset="0.45" stopColor={C.sweater} />
            <stop offset="1" stopColor={C.sweaterShade} />
          </linearGradient>
          <radialGradient id="sc-vignette" cx="0.5" cy="0.45" r="0.75">
            <stop offset="0.55" stopColor="#000" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity="0.55" />
          </radialGradient>
          <clipPath id="sc-window">
            <rect x="80" y="92" width="240" height="262" rx="4" />
          </clipPath>
          <clipPath id="sc-screen">
            <rect x="402" y="262" width="396" height="216" rx="4" />
          </clipPath>
        </defs>

        {/* ---------- Back layer: wall, window, logo, shelf ---------- */}
        <motion.g style={{ x: backX, y: backY }}>
          <rect x="-40" y="-40" width="1280" height="800" fill="url(#sc-wall)" />
          {Array.from({ length: 22 }, (_, i) => (
            <line key={i} x1={i * 60} y1="-40" x2={i * 60} y2="522" stroke="#fff" strokeOpacity="0.025" strokeWidth="2" />
          ))}

          {/* Window: night sky */}
          <g clipPath="url(#sc-window)">
            <rect x="80" y="92" width="240" height="262" fill="url(#sc-sky)" />
            <circle cx="262" cy="150" r="70" fill="url(#sc-moon)" />
            <circle cx="262" cy="150" r="20" fill="#f3e6c4" />
            <circle cx="255" cy="145" r="4" fill="#e2d2ae" />
            <circle cx="268" cy="158" r="3" fill="#e2d2ae" />
            {stars.map(([x, y], i) => (
              <circle key={i} className="star" cx={x} cy={y} r={i % 3 === 0 ? 1.6 : 1} fill="#f3e6c4" />
            ))}
            <path d="M80 300 Q150 250 220 285 T320 270 V354 H80Z" fill="#16243a" />
            <path d="M80 330 Q170 290 250 320 T320 315 V354 H80Z" fill="#0f1a2a" />
            <circle cx="132" cy="296" r="13" fill="#0c1522" />
            <rect x="130" y="296" width="3" height="22" fill="#0c1522" />
          </g>
          <rect x="80" y="92" width="240" height="262" rx="4" fill="none" stroke={C.frame} strokeWidth="10" />
          <line x1="200" y1="92" x2="200" y2="354" stroke={C.frame} strokeWidth="6" />
          <line x1="80" y1="222" x2="320" y2="222" stroke={C.frame} strokeWidth="6" />
          <rect x="64" y="354" width="272" height="12" rx="2" fill={C.woodLight} />

          {/* Curtain rod + curtains */}
          <line x1="34" y1="74" x2="366" y2="74" stroke="#3a2e26" strokeWidth="5" strokeLinecap="round" />
          <circle cx="34" cy="74" r="6" fill={C.gold} />
          <circle cx="366" cy="74" r="6" fill={C.gold} />
          <g className="curtain">
            <path d="M44 74 H112 Q118 220 104 392 Q78 400 50 392 Q38 230 44 74Z" fill={C.curtain} />
            <path d="M64 80 Q70 230 62 390 M88 80 Q94 230 86 392" stroke={C.curtainFold} strokeWidth="5" fill="none" />
          </g>
          <g className="curtain right">
            <path d="M288 74 H356 Q362 230 350 392 Q322 400 296 392 Q282 220 288 74Z" fill={C.curtain} />
            <path d="M310 80 Q316 230 308 392 M334 80 Q340 230 332 390" stroke={C.curtainFold} strokeWidth="5" fill="none" />
          </g>

          {/* Wall logo: EUTOPIA VENTURES in gold foil, with picture light */}
          <path d="M520 40 L740 40 L800 250 L460 250 Z" fill="url(#sc-picture)" />
          <rect x="585" y="34" width="90" height="8" rx="4" fill="#2b2320" />
          <rect x="595" y="40" width="70" height="3" rx="1.5" fill={C.goldLight} opacity="0.85" />
          <rect x="500" y="58" width="260" height="168" rx="8" fill="#120f0e" stroke="url(#sc-foil)" strokeWidth="2.5" />
          <rect x="512" y="70" width="236" height="144" rx="4" fill="none" stroke={C.gold} strokeOpacity="0.18" />
          <g transform="translate(580 86) scale(0.42)">
            <path d={E_PATH} fill="url(#sc-foil)" />
            <path d={U_PATH} fill="url(#sc-foil)" stroke="#120f0e" strokeWidth="10" paintOrder="stroke" />
          </g>
          <text x="630" y="176" textAnchor="middle" fill="url(#sc-foil)" style={{ fontFamily: "var(--font-clash)", fontWeight: 600, fontSize: 27, letterSpacing: 1 }}>
            EUTOPIA
          </text>
          <text x="633" y="197" textAnchor="middle" fill={C.gold} style={{ fontFamily: "var(--font-satoshi)", fontWeight: 500, fontSize: 10, letterSpacing: 7 }}>
            VENTURES
          </text>

          {/* Pinned wireframe sketch + sticky notes */}
          <g transform="translate(0 -40)">
          <g transform="rotate(4 950 140)">
            <rect x="900" y="80" width="104" height="124" rx="2" fill="#d9cfbb" opacity="0.82" />
            <circle cx="952" cy="82" r="4" fill="#b0473a" />
            <rect x="912" y="96" width="80" height="10" rx="2" fill="#9c9488" opacity="0.6" />
            <rect x="912" y="114" width="36" height="34" rx="2" fill="#c7a76a" opacity="0.7" />
            <rect x="954" y="114" width="38" height="5" rx="2" fill="#9c9488" opacity="0.6" />
            <rect x="954" y="124" width="30" height="5" rx="2" fill="#9c9488" opacity="0.6" />
            <rect x="954" y="134" width="34" height="5" rx="2" fill="#9c9488" opacity="0.6" />
            <rect x="912" y="160" width="80" height="16" rx="8" fill="#2c4537" opacity="0.8" />
          </g>
          <rect x="1024" y="120" width="40" height="40" rx="2" fill="#d4a94f" opacity="0.75" transform="rotate(-6 1044 140)" />
          <rect x="1060" y="150" width="38" height="38" rx="2" fill="#c97b55" opacity="0.7" transform="rotate(5 1079 169)" />
          <path d="M1032 134 h22 M1032 142 h16" stroke="#5c4318" strokeWidth="2" transform="rotate(-6 1044 140)" />
          </g>

          {/* Shelf with books */}
          <rect x="880" y="262" width="240" height="10" rx="2" fill={C.woodLight} />
          <rect x="900" y="272" width="6" height="18" fill={C.wood} />
          <rect x="1092" y="272" width="6" height="18" fill={C.wood} />
          {[
            [900, 200, 16, "#2f4a3a"],
            [918, 208, 14, "#6a3626"],
            [934, 196, 18, "#8a6a2f"],
            [954, 212, 12, "#2a3550"],
            [968, 204, 16, "#4a3a2e"],
          ].map(([x, y, w, c], i) => (
            <rect key={i} x={x as number} y={y as number} width={w as number} height={262 - (y as number)} rx="1.5" fill={c as string} />
          ))}
          <rect x="990" y="214" width="14" height="48" rx="1.5" fill="#3d5e48" transform="rotate(-12 997 262)" />
          <path d="M1056 262 h30 l-4 -26 h-22z" fill="#7a3f28" />
          <path d="M1071 236 q-16 -22 -6 -40 M1071 236 q12 -26 2 -46 M1071 236 q20 -14 22 -32" stroke="#3d5e48" strokeWidth="5" strokeLinecap="round" fill="none" />
          <circle cx="1040" cy="248" r="13" fill="#2a3550" />
          <circle cx="1036" cy="244" r="4" fill="#8fb3d9" opacity="0.6" />
        </motion.g>

        {/* ---------- Middle layer: desk, monitor, lamp, PC, props ---------- */}
        <motion.g style={{ x: midX }}>
          {/* Desk */}
          <rect x="-40" y="518" width="1280" height="22" fill={C.woodLight} />
          <rect x="-40" y="518" width="1280" height="2.5" fill="#6b5442" />
          <rect x="-40" y="540" width="1280" height="200" fill={C.deskFront} />
          <rect x="930" y="540" width="210" height="180" fill="#211b17" />
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <rect x="938" y={548 + i * 58} width="194" height="52" rx="3" fill="#2a221d" />
              <rect x="1012" y={570 + i * 58} width="46" height="5" rx="2.5" fill={C.goldDeep} />
            </g>
          ))}

          {/* Lamp */}
          <ellipse cx="292" cy="517" rx="34" ry="6" fill="#151110" />
          <line x1="292" y1="514" x2="318" y2="430" stroke="#2e2622" strokeWidth="7" strokeLinecap="round" />
          <line x1="318" y1="430" x2="372" y2="398" stroke="#2e2622" strokeWidth="7" strokeLinecap="round" />
          <circle cx="318" cy="430" r="6" fill={C.goldDeep} />
          <g className="lamp-glow">
            <path d="M372 404 L392 404 L560 520 L300 520 Z" fill="url(#sc-cone)" />
            <circle cx="382" cy="404" r="120" fill="url(#sc-lamp)" />
          </g>
          <path d="M356 384 L398 392 L392 412 L364 408 Z" fill="#7a3b24" />
          <path d="M364 408 L392 412" stroke="#ffd88a" strokeWidth="3" strokeLinecap="round" />

          {/* Monitor */}
          <ellipse cx="600" cy="370" rx="320" ry="170" fill="url(#sc-screenglow)" />
          <rect x="390" y="250" width="420" height="240" rx="12" fill="#0a0a0b" stroke="#2a2a2e" strokeWidth="2" />
          <g clipPath="url(#sc-screen)">
            <rect x="402" y="262" width="396" height="216" fill="#111215" />
            <rect x="402" y="262" width="70" height="216" fill="#0d0e10" />
            <rect x="402" y="262" width="396" height="20" fill="#0c0d0f" />
            <rect x="472" y="262" width="76" height="20" fill="#16171b" />
            <rect x="472" y="280" width="76" height="2" fill={C.gold} />
            <text x="482" y="276" fill={C.goldLight} style={{ fontFamily: "var(--font-jetbrains)", fontSize: 8.5 }}>studio.tsx</text>
            <text x="560" y="276" fill="#6f6a62" style={{ fontFamily: "var(--font-jetbrains)", fontSize: 8.5 }}>works.ts</text>
            {["app", "components", "hero", "content"].map((t, i) => (
              <text key={t} x="414" y={302 + i * 16} fill={i === 2 ? C.goldLight : "#6f6a62"} style={{ fontFamily: "var(--font-jetbrains)", fontSize: 8 }}>
                ▸ {t}
              </text>
            ))}
            {code.map((line, i) => {
              let x = 508 + line.indent * 14;
              return (
                <g key={i}>
                  <text x="486" y={304 + i * 17} fill="#4b4740" style={{ fontFamily: "var(--font-jetbrains)", fontSize: 9 }}>
                    {i + 1}
                  </text>
                  <text y={304 + i * 17} style={{ fontFamily: "var(--font-jetbrains)", fontSize: 10.5 }}>
                    {line.parts.map(([t, c], j) => {
                      const el = (
                        <tspan key={j} x={j === 0 ? x : undefined} fill={c}>
                          {t}
                        </tspan>
                      );
                      x += t.length * 6.3;
                      return el;
                    })}
                  </text>
                </g>
              );
            })}
            <rect className="typing-line" x="508" y="465" width="120" height="3" rx="1.5" fill={C.gold} opacity="0.5" />
            <rect className="cursor" x="516" y="458" width="2" height="12" fill={C.goldLight} />
          </g>
          <rect x="586" y="490" width="28" height="22" fill="#18181b" />
          <rect x="548" y="511" width="104" height="8" rx="4" fill="#202024" />

          {/* PC tower */}
          <g transform="translate(88 0)">
          <rect x="846" y="356" width="84" height="163" rx="8" fill="#111113" stroke="#2a2a2e" strokeWidth="2" />
          <rect x="858" y="370" width="4" height="136" rx="2" className="pc-light" fill={C.gold} />
          <circle cx="894" cy="404" r="20" fill="none" stroke="#25252a" strokeWidth="3" />
          <circle cx="894" cy="404" r="20" fill="none" stroke={C.gold} strokeOpacity="0.35" strokeWidth="1" className="pc-light" />
          <circle cx="894" cy="458" r="20" fill="none" stroke="#25252a" strokeWidth="3" />
          <circle cx="894" cy="458" r="20" fill="none" stroke={C.gold} strokeOpacity="0.35" strokeWidth="1" className="pc-light" />
          <circle cx="894" cy="404" r="5" fill="#1c1c20" />
          <circle cx="894" cy="458" r="5" fill="#1c1c20" />
          <circle cx="914" cy="497" r="3.5" fill={C.goldLight} />
          </g>

          {/* Keyboard + mouse */}
          <rect x="334" y="507" width="214" height="12" rx="3" fill="#1d1d21" />
          <rect x="340" y="510" width="202" height="2" rx="1" fill="#2c2c31" />
          <rect x="340" y="514" width="202" height="2" rx="1" fill="#2c2c31" />
          <rect x="860" y="506" width="56" height="13" rx="3" fill="#18181b" />
          <ellipse cx="890" cy="513" rx="9" ry="5" fill="#2a2a30" />

          {/* Mug with steam */}
          <g transform="translate(66 0)">
          <g className="steam" fill="none" stroke="#e8dcc4" strokeWidth="2.5" strokeLinecap="round" opacity="0.6">
            <path d="M992 482 q-6 -10 0 -20 t0 -20" />
            <path d="M1002 484 q6 -10 0 -20 t0 -22" />
            <path d="M1012 482 q-6 -10 0 -20 t0 -18" />
          </g>
          <rect x="984" y="486" width="36" height="32" rx="4" fill="#e2d6be" />
          <rect x="984" y="496" width="36" height="5" fill={C.goldDeep} />
          <path d="M1020 494 q14 0 14 10 t-14 10" fill="none" stroke="#e2d6be" strokeWidth="5" />
          </g>

          {/* Plant */}
          <g transform="translate(44 0)">
          <g>
            {[
              "M1110 470 Q1078 410 1088 330",
              "M1110 470 Q1112 400 1128 320",
              "M1110 470 Q1140 420 1166 360",
              "M1110 470 Q1086 440 1052 392",
              "M1110 470 Q1124 430 1150 396",
            ].map((d, i) => (
              <path key={i} className="leaf" d={d} stroke={i % 2 ? "#3d5e48" : "#2f4a3a"} strokeWidth="11" strokeLinecap="round" fill="none" />
            ))}
          </g>
          <path d="M1080 466 H1140 L1132 518 H1088 Z" fill="#7a3f28" />
          <rect x="1076" y="462" width="68" height="10" rx="3" fill="#8a4a30" />
          </g>
        </motion.g>

        {/* ---------- Front layer: the two founders ---------- */}
        <motion.g style={{ x: frontX, y: frontY }}>
          {/* ===== Sayan (left): medium-long hair, fade, green hoodie ===== */}
          <g transform="translate(-60 -62)">
            {/* arms to keyboard (desk top is at local y≈580) */}
            <path d="M430 566 L398 604 L410 578" stroke={C.hoodieShade} strokeWidth="25" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M570 566 L602 604 L590 578" stroke={C.hoodieShade} strokeWidth="25" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <ellipse className="hand-a" cx="412" cy="574" rx="11" ry="6.5" fill={C.skinS} />
            <ellipse className="hand-b" cx="588" cy="574" rx="11" ry="6.5" fill={C.skinS} />
            {/* torso */}
            <path d="M412 740 L418 596 Q424 552 470 542 L530 542 Q576 552 582 596 L588 740 Z" fill="url(#sc-hoodie)" />
            {/* neck */}
            <path d="M486 500 H514 L518 548 H482 Z" fill={C.skinSShade} />
            {/* hood */}
            <path d="M450 548 Q500 524 550 548 Q554 606 500 622 Q446 606 450 548 Z" fill={C.hoodieShade} />
            <path d="M466 552 Q500 538 534 552 Q534 594 500 604 Q466 594 466 552 Z" fill={C.hoodLining} />
            <path d="M478 560 Q500 552 522 560" stroke="#5c3818" strokeWidth="3" fill="none" />
            {/* head + ears */}
            <ellipse cx="461" cy="478" rx="7" ry="11" fill={C.skinSShade} />
            <ellipse cx="539" cy="478" rx="7" ry="11" fill={C.skinS} />
            <ellipse cx="500" cy="470" rx="39" ry="45" fill={C.skinS} />
            {/* hair: volume on top, longer at the back, faded sides */}
            <path
              d="M459 476 C450 436 470 404 502 404 C536 404 556 432 542 478 C544 494 538 506 528 512 C516 518 484 518 472 512 C462 506 456 492 459 476 Z"
              fill="url(#sc-hair-s)"
            />
            <path d="M470 418 Q492 400 520 410 Q536 418 540 436" stroke="#3a2a21" strokeWidth="3" fill="none" strokeLinecap="round" />
            <path d="M478 430 Q500 416 526 428" stroke="#33251d" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <path d="M484 470 Q490 490 486 506 M500 468 Q504 490 500 510 M516 470 Q512 490 516 506" stroke="#2a1e18" strokeWidth="2" fill="none" />
            {/* warm rim light from the lamp */}
            <path d="M462 470 C456 440 470 412 496 406" stroke="#e0a160" strokeOpacity="0.45" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <path d="M420 600 Q424 560 466 546" stroke="#e0a160" strokeOpacity="0.3" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            {/* chair back */}
            <rect x="436" y="652" width="128" height="80" rx="18" fill={C.chair} />
            <rect x="436" y="652" width="128" height="80" rx="18" fill="none" stroke={C.gold} strokeOpacity="0.35" />
          </g>

          {/* ===== Debanjan (right): short hair, terracotta sweater, pointing at the screen ===== */}
          <g transform="translate(36 -62)">
            {/* right arm to mouse */}
            <g className="mouse-hand">
              <path d="M838 566 L870 604 L854 578" stroke={C.sweaterShade} strokeWidth="26" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              <ellipse cx="854" cy="574" rx="11" ry="6.5" fill={C.skinD} />
            </g>
            {/* torso */}
            <path d="M672 740 L678 598 Q684 552 732 542 L796 542 Q844 552 850 598 L856 740 Z" fill="url(#sc-sweater)" />
            {/* left arm raised, pointing at the monitor */}
            <g className="point-arm">
              <path d="M692 566 L652 522 L666 446" stroke={C.sweater} strokeWidth="25" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              <path d="M692 566 L652 522" stroke={C.sweaterShade} strokeWidth="25" strokeLinecap="round" fill="none" />
              <ellipse cx="668" cy="438" rx="9" ry="11" fill={C.skinD} transform="rotate(12 668 438)" />
              <path d="M671 430 L676 408" stroke={C.skinD} strokeWidth="5.5" strokeLinecap="round" />
            </g>
            {/* neck + tee collar */}
            <path d="M750 500 H778 L782 548 H746 Z" fill={C.skinDShade} />
            <path d="M734 546 Q764 532 794 546 L790 556 Q764 546 738 556 Z" fill="#d9cfbb" />
            {/* head + ears */}
            <ellipse cx="723" cy="476" rx="7" ry="11" fill={C.skinD} />
            <ellipse cx="805" cy="476" rx="7" ry="11" fill={C.skinDShade} />
            <ellipse cx="764" cy="468" rx="41" ry="46" fill={C.skinD} />
            {/* short hair */}
            <path
              d="M724 466 C720 430 740 412 764 412 C790 412 810 430 804 466 C804 480 800 490 794 496 C776 502 752 502 734 496 C728 490 724 480 724 466 Z"
              fill="url(#sc-hair-d)"
            />
            <path d="M738 428 Q764 414 792 428" stroke="#2f221b" strokeWidth="2" fill="none" strokeLinecap="round" />
            <path d="M742 446 Q764 436 788 446" stroke="#2b1f19" strokeWidth="1.8" fill="none" strokeLinecap="round" />
            {/* chair back */}
            <rect x="700" y="652" width="128" height="80" rx="18" fill={C.chair} />
            <rect x="700" y="652" width="128" height="80" rx="18" fill="none" stroke={C.gold} strokeOpacity="0.35" />
          </g>
        </motion.g>

        {/* ---------- Atmosphere ---------- */}
        <g aria-hidden>
          {dust.map(([x, y, r, d, delay, dx], i) => (
            <circle
              key={i}
              className="dust"
              cx={x}
              cy={y}
              r={r}
              fill="#ffe2a0"
              style={{ ["--d" as string]: `${d}s`, ["--delay" as string]: `${delay}s`, ["--dx" as string]: `${dx}px`, ["--o" as string]: i < 8 ? 0.8 : 0.4 } as React.CSSProperties}
            />
          ))}
        </g>
        <rect x="0" y="0" width="1200" height="720" fill="url(#sc-vignette)" pointerEvents="none" />
      </svg>
    </div>
  );
}
