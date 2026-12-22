"use client";

import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";
import Image from "next/image";
import { useRef, type ReactNode } from "react";
import { WisteriaButton, WisteriaTrigger } from "@/components/anime/WisteriaTrigger";
import { HiddenTag } from "@/components/ui/HiddenTag";
import { SakuraFall } from "@/components/ui/SakuraFall";
import { Headline } from "@/components/sections/Headline";
import { sectionHeadings, statusLabel, works as defaultWorks, type SectionHeading, type Work } from "@/content/site";
import type { ShownWork } from "@/lib/visibility-schema";

const isTodo = (s: string | null | undefined) => !s || s.trim().startsWith("TODO");
const pad = (n: number) => String(n).padStart(2, "0");

/** Selected works: sticky cards that stack as you scroll. */
export function Works({ works = defaultWorks, heading = sectionHeadings.works }: { works?: ShownWork[]; heading?: SectionHeading }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });

  return (
    <section id="works" aria-labelledby="works-title" className="px-4 pt-24 pb-12 [--wk-step:0.75rem] [--wk-top:5rem] sm:px-6 sm:[--wk-step:1.25rem] sm:[--wk-top:6rem] sm:pt-36 sm:pb-16">
      <div className="mx-auto max-w-[1240px]">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="eyebrow">
              <span className="text-gold">✦</span> {heading.eyebrow}
            </p>
            <h2
              id="works-title"
              className="mt-5 max-w-[16ch] font-display text-[clamp(2.2rem,5.5vw,4.6rem)] font-medium leading-[1] tracking-[-0.025em] text-cream"
            >
              <Headline h={heading} />
            </h2>
          </div>
          {heading.body && <p className="max-w-sm leading-relaxed text-muted">{heading.body}</p>}
        </div>

        <div ref={ref} className="mt-10 sm:mt-20">
          {works.map((w, i) => (
            <WorkCard key={w.id} work={w} index={i} total={works.length} progress={scrollYProgress} />
          ))}
        </div>
      </div>
    </section>
  );
}

function WorkCard({
  work,
  index,
  total,
  progress,
}: {
  work: ShownWork;
  index: number;
  total: number;
  progress: MotionValue<number>;
}) {
  const reduce = useReducedMotion();
  const isLast = index === total - 1;
  // Each card shrinks a little as the cards after it stack on top.
  const target = 1 - (total - 1 - index) * 0.035;
  const scale = useTransform(progress, [index / total, 1], [1, reduce ? 1 : target]);
  const dim = useTransform(progress, [index / total, 1], [0, reduce || isLast ? 0 : 0.45]);

  const oneLiner = isTodo(work.oneLiner) ? null : work.oneLiner;

  return (
    <div
      className={`sticky ${isLast ? "" : "pb-[6vh] sm:pb-[12vh]"}`}
      style={{ top: `calc(var(--wk-top) + ${index} * var(--wk-step))` }}
    >
      <motion.article
        style={{ scale, transformOrigin: "50% 0%" }}
        aria-labelledby={`work-${work.id}`}
        className="hairline relative grid overflow-hidden rounded-[2rem] tile-solid shadow-[0_-20px_60px_-30px_rgba(0,0,0,0.9)] md:min-h-[min(68vh,560px)] md:grid-cols-[1fr_1.15fr]"
      >
        <Wrap work={work}>
        {/* Text side */}
        <div className="flex flex-col p-6 sm:p-9 md:p-11">
          <div className="flex items-center justify-between gap-4">
            <span className="eyebrow">
              {pad(index + 1)} / {pad(total)}
            </span>
            {work.hidden && <HiddenTag inline />}
            <StatusPill status={work.status} />
          </div>

          <h3
            id={`work-${work.id}`}
            className="mt-8 font-display text-[clamp(2.2rem,4.6vw,3.9rem)] font-medium leading-[0.95] tracking-[-0.025em] text-cream md:mt-auto"
          >
            {work.name}
          </h3>

          {oneLiner && <p className="mt-4 max-w-md leading-relaxed text-muted">{oneLiner}</p>}

          {work.tags.length > 0 && (
            <ul className="mt-6 flex flex-wrap gap-2" aria-label="Tags">
              {work.tags.map((t) => (
                <li key={t} className="rounded-full border border-line px-3 py-1 text-xs text-cream/80">
                  {t}
                </li>
              ))}
            </ul>
          )}

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
            <span className="eyebrow">{work.year ?? statusLabel[work.status]}</span>
            {work.url ? (
              <a
                href={work.url}
                {...(work.url.startsWith("/") ? {} : { target: "_blank", rel: "noopener noreferrer" })}
                className="sheen group inline-flex h-11 items-center gap-2 rounded-full border border-gold/60 px-5 text-sm font-medium text-gold-light transition-colors hover:border-gold-light hover:bg-gold/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
              >
                Open {work.name}
                <span aria-hidden className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5">
                  ↗
                </span>
                {!work.url.startsWith("/") && <span className="sr-only">(opens in a new tab)</span>}
              </a>
            ) : work.id === "anime-expos" ? (
              <WisteriaButton />
            ) : (
              <span className="text-sm text-muted">Not public yet</span>
            )}
          </div>
        </div>

        {/* Visual side: abstract placeholder art until real screenshots exist */}
        <div
          className="relative min-h-[220px] overflow-hidden border-t border-line sm:min-h-[300px] md:border-t-0 md:border-l"
          style={{ background: `radial-gradient(120% 90% at 70% 20%, ${work.visual.to}, ${work.visual.from} 70%)` }}
          aria-hidden={work.image ? undefined : true}
        >
          {work.image ? (
            <>
              {work.image.fit === "contain" && (
                // Same picture, blurred and enlarged, fills the space the whole image leaves free
                <Image src={work.image.src} alt="" aria-hidden fill sizes="30vw" className="scale-110 object-cover opacity-70 blur-2xl" />
              )}
              <Image
                src={work.image.src}
                alt={work.image.alt}
                fill
                sizes="(min-width: 768px) 55vw, 100vw"
                className={work.image.fit === "contain" ? "object-contain" : "object-cover"}
                style={{ objectPosition: work.image.position ?? "center" }}
              />
            </>
          ) : (
            <>
              <Motif id={work.id} accent={work.visual.accent} />
              <span className="pointer-events-none absolute -bottom-[0.18em] -right-[0.04em] select-none font-display text-[clamp(8rem,18vw,15rem)] font-semibold leading-none tracking-[-0.05em] text-cream/[0.06]">
                {work.name.charAt(0)}
              </span>
            </>
          )}
        </div>
        </Wrap>

        {work.id === "anime-expos" && <SakuraFall />}

        <motion.div style={{ opacity: dim }} className="pointer-events-none absolute inset-0 rounded-[inherit] bg-ink" />
      </motion.article>
    </div>
  );
}

/** Anime card: the whole card opens the wisteria scene. `contents` keeps the article's grid intact. */
function Wrap({ work, children }: { work: ShownWork; children: ReactNode }) {
  return work.id === "anime-expos" ? <WisteriaTrigger className="contents">{children}</WisteriaTrigger> : <>{children}</>;
}

function StatusPill({ status }: { status: Work["status"] }) {
  const live = status === "live";
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[0.7rem] uppercase tracking-[0.14em] ${
        live ? "border-gold/50 text-gold-light" : "border-line text-muted"
      }`}
    >
      <span className="relative flex size-1.5">
        {live && <span className="absolute inset-0 animate-ping rounded-full bg-gold-light opacity-60" />}
        <span className={`relative size-1.5 rounded-full ${live ? "bg-gold-light" : "bg-muted/70"}`} />
      </span>
      {statusLabel[status]}
    </span>
  );
}

/** Simple line-art motif per project, drawn in the accent colour. */
function Motif({ id, accent }: { id: string; accent: string }) {
  const common = { fill: "none", stroke: accent, strokeWidth: 1.2, vectorEffect: "non-scaling-stroke" as const };
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full opacity-70">
      {id === "skyhaze" && (
        <g>
          <circle cx="250" cy="120" r="46" {...common} strokeOpacity={0.9} />
          <circle cx="250" cy="120" r="70" {...common} strokeOpacity={0.35} />
          <circle cx="250" cy="120" r="98" {...common} strokeOpacity={0.15} />
          {[0, 1, 2, 3, 4].map((i) => (
            <line key={i} x1={40 + i * 12} x2={400} y1={200 + i * 16} y2={200 + i * 16} {...common} strokeOpacity={0.5 - i * 0.08} />
          ))}
          <path d="M90 230 q10 -22 20 0 t20 0 t20 0 t20 0" {...common} strokeOpacity={0.6} />
        </g>
      )}
      {id === "fandom-fest" && (
        <g>
          {[-2, -1, 0, 1, 2].map((i) => (
            <path key={i} d={`M200 -10 L${200 + i * 70 - 40} 300 L${200 + i * 70 + 40} 300 Z`} {...common} strokeOpacity={0.18 + (2 - Math.abs(i)) * 0.15} />
          ))}
          <ellipse cx="200" cy="270" rx="150" ry="18" {...common} strokeOpacity={0.5} />
        </g>
      )}
      {id === "anime-expos" && (
        <g>
          {[0, 1, 2, 3].map((i) => (
            <path key={`b${i}`} d={`M${70 + i * 80} 20 v70 l20 -12 l20 12 v-70`} {...common} strokeOpacity={0.25 + (i % 2) * 0.35} />
          ))}
          <path d="M40 220 H360" {...common} strokeOpacity={0.6} />
          {Array.from({ length: 11 }, (_, i) => (
            <circle key={`c${i}`} cx={50 + i * 30} cy={252 + (i % 2) * 8} r="9" {...common} strokeOpacity={0.3 + (i % 3) * 0.15} />
          ))}
        </g>
      )}
      {id === "eutopia-chat" && (
        <g>
          <rect x="90" y="80" width="150" height="80" rx="40" {...common} strokeOpacity={0.8} />
          <path d="M120 160 l-12 22 l30 -22" {...common} strokeOpacity={0.8} />
          <rect x="170" y="140" width="150" height="80" rx="40" {...common} strokeOpacity={0.4} />
          <path d="M290 220 l12 22 l-30 -22" {...common} strokeOpacity={0.4} />
          {[0, 1, 2].map((i) => (
            <circle key={i} cx={145 + i * 20} cy="120" r="3.5" fill={accent} fillOpacity={0.8 - i * 0.2} />
          ))}
        </g>
      )}
      {id === "portfolio-maker" && (
        <g>
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((c) => (
              <rect
                key={`${r}${c}`}
                x={90 + c * 76}
                y={50 + r * 70}
                width="64"
                height="56"
                rx="8"
                {...common}
                strokeOpacity={r === 1 && c === 1 ? 0.95 : 0.28}
              />
            )),
          )}
        </g>
      )}
    </svg>
  );
}
