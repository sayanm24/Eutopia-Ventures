"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useId, useRef, useState } from "react";
import { Headline } from "@/components/sections/Headline";
import { processTracks as defaultTracks, sectionHeadings, type ProcessTrack, type SectionHeading } from "@/content/site";

const ease = [0.22, 1, 0.36, 1] as const;

export function Process({ heading = sectionHeadings.process, processTracks = defaultTracks }: { heading?: SectionHeading; processTracks?: ProcessTrack[] }) {
  const [trackIdx, setTrackIdx] = useState(0);
  const [stepIdx, setStepIdx] = useState(2); // open on "Live prototype": our most distinctive step
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const uid = useId();
  const track = processTracks[trackIdx];
  const step = track.steps[Math.min(stepIdx, track.steps.length - 1)];
  const weeks = Array.from({ length: track.weeks }, (_, i) => i + 1);

  const onTabKey = (e: React.KeyboardEvent, i: number) => {
    const n = processTracks.length;
    const next = e.key === "ArrowRight" ? (i + 1) % n : e.key === "ArrowLeft" ? (i - 1 + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
    if (next < 0) return;
    e.preventDefault();
    setTrackIdx(next);
    tabs.current[next]?.focus();
  };

  return (
    <section id="process" aria-labelledby="process-title" className="px-4 py-20 sm:px-6 sm:py-32">
      <div className="mx-auto max-w-[1240px]">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="eyebrow">
              <span className="text-gold">✦</span> {heading.eyebrow}
            </p>
            <h2
              id="process-title"
              className="mt-5 max-w-[15ch] font-display text-[clamp(2.2rem,5.5vw,4.6rem)] font-medium leading-[1] tracking-[-0.025em] text-cream"
            >
              <Headline h={heading} />
            </h2>
          </div>
          {heading.body && <p className="max-w-sm leading-relaxed text-muted">{heading.body}</p>}
        </div>

        <div role="tablist" aria-label="Project type" className="mt-12 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
          {processTracks.map((t, i) => {
            const selected = i === trackIdx;
            return (
              <button
                key={t.id}
                ref={(el) => {
                  tabs.current[i] = el;
                }}
                role="tab"
                id={`${uid}-tab-${t.id}`}
                aria-selected={selected}
                aria-controls={`${uid}-panel`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setTrackIdx(i)}
                onKeyDown={(e) => onTabKey(e, i)}
                className={`relative h-11 shrink-0 rounded-full px-5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold ${
                  selected ? "text-ink" : "border border-line text-cream/80 hover:border-gold/50 hover:text-cream"
                }`}
              >
                {selected && <motion.span layoutId={`${uid}-pill`} className="bg-foil absolute inset-0 rounded-full" transition={{ duration: 0.45, ease }} />}
                <span className="relative font-medium">{t.label}</span>
              </button>
            );
          })}
        </div>

        <div
          role="tabpanel"
          id={`${uid}-panel`}
          aria-labelledby={`${uid}-tab-${track.id}`}
          className="hairline mt-6 overflow-hidden rounded-[2rem] bg-tile-solid"
        >
          {/* Gantt */}
          <div className="overflow-x-auto">
            <div className="min-w-[640px] p-5 sm:p-8">
              <div className="grid grid-cols-[150px_1fr] gap-x-4 sm:grid-cols-[190px_1fr]">
                <span className="eyebrow sticky left-0 z-10 -ml-5 self-end bg-tile-solid pl-5 sm:-ml-8 sm:pl-8">Step</span>
                <div className="grid" style={{ gridTemplateColumns: `repeat(${track.weeks}, minmax(0,1fr))` }}>
                  {weeks.map((w) => (
                    <span key={w} className="eyebrow border-l border-line pb-3 pl-2">
                      W{w}
                    </span>
                  ))}
                </div>
              </div>

              <ul className="mt-1">
                {track.steps.map((s, i) => {
                  const active = s === step;
                  return (
                    <li key={s.name} className="grid grid-cols-[150px_1fr] items-center gap-x-4 sm:grid-cols-[190px_1fr]">
                      <button
                        type="button"
                        onClick={() => setStepIdx(i)}
                        aria-pressed={active}
                        className={`sticky left-0 z-10 -ml-5 self-stretch bg-tile-solid py-3 pl-5 pr-2 text-left text-sm leading-snug transition-colors sm:-ml-8 sm:pl-8 focus-visible:outline-2 focus-visible:outline-gold ${
                          active ? "text-gold-light" : "text-cream/80 hover:text-cream"
                        }`}
                      >
                        {s.name}
                      </button>
                      <div className="relative grid h-full" style={{ gridTemplateColumns: `repeat(${track.weeks}, minmax(0,1fr))` }}>
                        {weeks.map((w) => (
                          <span key={w} className="border-l border-line/60" aria-hidden />
                        ))}
                        <motion.button
                          type="button"
                          tabIndex={-1}
                          aria-hidden
                          onClick={() => setStepIdx(i)}
                          initial={false}
                          animate={{
                            left: `${((s.start - 1) / track.weeks) * 100}%`,
                            width: `${((s.end - s.start + 1) / track.weeks) * 100}%`,
                          }}
                          transition={{ duration: 0.6, ease }}
                          className={`absolute top-1/2 h-7 -translate-y-1/2 rounded-full px-1 ${
                            active
                              ? "bg-foil shadow-[0_6px_24px_-8px_rgba(212,169,79,0.8)]"
                              : s.ongoing
                                ? "border border-dashed border-gold/50 bg-gold/5"
                                : "border border-gold/30 bg-gold/15 hover:bg-gold/25"
                          }`}
                        >
                          {s.aiAccelerated && (
                            <span className={`absolute top-1/2 right-2 -translate-y-1/2 font-mono text-[0.6rem] tracking-widest ${active ? "text-ink" : "text-gold-light"}`}>
                              AI
                            </span>
                          )}
                        </motion.button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          {/* Step detail */}
          <div className="border-t border-line p-6 sm:p-8" aria-live="polite">
            <AnimatePresence mode="wait">
              <motion.div
                key={track.id + step.name}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.3, ease }}
                className="grid gap-6 md:grid-cols-[1fr_1fr]"
              >
                <div>
                  <p className="eyebrow">
                    {step.start === step.end ? `Week ${step.start}` : `Weeks ${step.start}–${step.end}`}
                    {step.ongoing && " · then ongoing"}
                    {step.aiAccelerated && <span className="text-gold-light"> · AI-accelerated</span>}
                  </p>
                  <h3 className="mt-3 font-display text-3xl font-medium tracking-[-0.01em] text-cream">{step.name}</h3>
                  <p className="mt-3 max-w-md leading-relaxed text-muted">{step.summary}</p>
                </div>
                <ul className="grid content-start gap-3">
                  {step.points.map((p, n) => (
                    <li key={`${n}-${p}`} className="flex gap-3 text-cream/90">
                      <span className="mt-2 size-1.5 shrink-0 rounded-full bg-gold" aria-hidden />
                      {p}
                    </li>
                  ))}
                </ul>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
        <p className="mt-4 text-sm text-muted">
          <span className="font-mono text-xs text-gold-light">AI</span> marks steps where AI tools help us move faster. We review every result ourselves.
        </p>
      </div>
    </section>
  );
}
