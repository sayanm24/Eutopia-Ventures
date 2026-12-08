"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { TimeIn } from "@/components/ui/Clock";
import { HiddenTag } from "@/components/ui/HiddenTag";
import { site, statusLabel, studioStory, works as defaultWorks } from "@/content/site";
import type { ShownWork } from "@/lib/visibility-schema";
import "./hero-scene.css";

/**
 * The studio is a path-traced 3D loop (32 s = 4 chapters x 8 s, seamless).
 * The timeline below is live HTML, synced to the video clock.
 */
const CHAPTER = 8;
const POSTER = "/media/studio-poster.jpg";

export function StudioScene({ works = defaultWorks }: { works?: ShownWork[] }) {
  const root = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const bars = useRef<(HTMLSpanElement | null)[]>([]);
  const userPaused = useRef(false);
  const visible = useRef(false);
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [ready, setReady] = useState(false);

  // Mouse parallax: a few pixels, so it reads as depth and never shows an edge.
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 50, damping: 18 });
  const sy = useSpring(my, { stiffness: 50, damping: 18 });
  const x = useTransform(sx, (v) => v * -8);
  const y = useTransform(sy, (v) => v * -5);

  const paint = useCallback(() => {
    const v = video.current;
    if (!v) return;
    const i = Math.min(studioStory.length - 1, Math.floor(v.currentTime / CHAPTER));
    const p = (v.currentTime - i * CHAPTER) / CHAPTER;
    bars.current.forEach((b, k) => {
      if (b) b.style.transform = `scaleX(${k < i ? 1 : k === i ? p : 0})`;
    });
    setActive(i);
  }, []);

  // Progress bars follow the video clock while it plays.
  useEffect(() => {
    if (!playing) return;
    let id = requestAnimationFrame(function tick() {
      paint();
      id = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(id);
  }, [playing, paint]);

  // Play only while on screen; never autoplay for reduced motion.
  useEffect(() => {
    const v = video.current;
    const el = root.current;
    if (!v || !el) return;
    if (v.readyState >= 2) setReady(true);
    const io = new IntersectionObserver(
      ([e]) => {
        visible.current = e.isIntersecting;
        if (!e.isIntersecting) v.pause();
        else if (!reduce && !userPaused.current) v.play().catch(() => {});
      },
      { threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduce]);

  function toggle() {
    const v = video.current;
    if (!v) return;
    userPaused.current = !v.paused;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  }

  function jump(i: number) {
    const v = video.current;
    if (!v) return;
    // When nothing is moving, land on the finished product instead of the title card.
    v.currentTime = i * CHAPTER + (v.paused ? 6 : 0.02);
  }

  function onMove(e: React.PointerEvent) {
    if (reduce || e.pointerType !== "mouse" || !root.current) return;
    const r = root.current.getBoundingClientRect();
    mx.set(((e.clientX - r.left) / r.width - 0.5) * 2);
    my.set(((e.clientY - r.top) / r.height - 0.5) * 2);
  }
  function onLeave() {
    mx.set(0);
    my.set(0);
  }

  const now = studioStory[active];

  return (
    <div ref={root}>
      <div
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        className="relative isolate aspect-[5/4] w-full overflow-hidden rounded-t-[2rem] sm:aspect-[5/3]"
      >
        <motion.div style={{ x, y }} className="absolute -inset-[10px]">
          <Image
            src={POSTER}
            alt="Night studio in Kolkata. Sayan, in a green hoodie and headphones, codes at a PC with a wide monitor. Debanjan, in a rust-red sweater, runs sales and users on a laptop beside him. The EUTOPIA VENTURES logo glows on the wall."
            fill
            preload
            sizes="(min-width: 1280px) 1240px, 100vw"
            className="studio-media object-cover"
          />
          <video
            ref={video}
            muted
            loop
            playsInline
            preload="auto"
            aria-hidden
            tabIndex={-1}
            onLoadedData={() => setReady(true)}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onSeeked={paint}
            className={`studio-media absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}
          >
            <source src="/media/studio-sm.mp4" type="video/mp4" media="(max-width: 640px)" />
            <source src="/media/studio.webm" type="video/webm" />
            <source src="/media/studio.mp4" type="video/mp4" />
          </video>
        </motion.div>

        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-4 bg-gradient-to-b from-ink/70 to-transparent p-4 pb-14 sm:p-6 sm:pb-16">
          <p className="eyebrow hidden !text-cream/85 sm:block">
            <span className="studio-dot text-gold">●</span> {site.location.split(",")[0]} ·{" "}
            <TimeIn timeZone={site.timeZone} suffix="IST" className="text-gold-light" />
          </p>
          <button
            type="button"
            onClick={toggle}
            aria-label={playing ? "Pause studio animation" : "Play studio animation"}
            className="pointer-events-auto -m-1 ml-auto grid size-11 place-items-center rounded-full border border-line-strong bg-ink/60 text-gold-light backdrop-blur transition-colors hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
          >
            <svg viewBox="0 0 16 16" className="size-4" fill="currentColor" aria-hidden>
              {playing ? <path d="M4 3h3v10H4zM9 3h3v10H9z" /> : <path d="M5 2.8v10.4L13 8z" />}
            </svg>
          </button>
        </div>

        {/* Who is doing what, in step with the two screens */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 bg-gradient-to-t from-ink/90 via-ink/45 to-transparent p-4 pt-16 text-sm sm:p-6 sm:pt-20 sm:text-base">
          <p>
            <span className="block font-medium text-cream">Sayan, CTO</span>
            <span key={now.build} className="studio-swap block text-cream/75">
              {now.build}
            </span>
          </p>
          <p className="text-right">
            <span className="block font-medium text-cream">Debanjan, CEO</span>
            <span key={now.business} className="studio-swap block text-cream/75">
              {now.business}
            </span>
          </p>
        </div>
      </div>

      {/* Story timeline */}
      <ol
        className="grid grid-cols-2 border-t border-line lg:grid-cols-[repeat(var(--n),minmax(0,1fr))]"
        style={{ "--n": Math.max(1, studioStory.filter((c) => works.some((w) => w.id === c.workId)).length) } as React.CSSProperties}
        aria-label="What we built, in order"
      >
        {studioStory.map((c, i) => {
          const work = works.find((w) => w.id === c.workId);
          if (!work) return null; // hidden work: its chapter label is omitted (the baked-in video still plays it)
          const on = i === active;
          return (
            <li key={c.workId}>
              <button
                type="button"
                onClick={() => jump(i)}
                aria-current={on ? "step" : undefined}
                className="group/ch relative block h-full w-full px-4 py-4 text-left transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gold sm:px-6 sm:py-5"
              >
                <span aria-hidden className="absolute inset-x-0 top-0 h-0.5 bg-line">
                  <span
                    ref={(el) => {
                      bars.current[i] = el;
                    }}
                    className="block h-full origin-left bg-foil"
                    style={{ transform: "scaleX(0)" }}
                  />
                </span>
                <span
                  className={`block font-display text-base font-medium transition-colors duration-500 sm:text-lg ${on ? "text-gold-light" : "text-cream/80 group-hover/ch:text-cream"}`}
                >
                  {c.name}
                </span>
                <span className="mt-0.5 flex items-center gap-2 text-sm text-muted">
                  {statusLabel[work.status]}
                  {work.hidden && <HiddenTag inline label="Hidden" />}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
