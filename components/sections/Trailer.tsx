"use client";

import { useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { CloseButton, Modal } from "@/components/ui/Modal";
import { Headline } from "@/components/sections/Headline";
import { sectionHeadings, trailer, type SectionHeading } from "@/content/site";

/**
 * Trailer: a muted preview loop that only loads when the section is near the
 * viewport and only plays while visible. Click opens the full player with sound.
 */
export function Trailer({ heading = sectionHeadings.trailer }: { heading?: SectionHeading }) {
  const box = useRef<HTMLButtonElement>(null);
  const preview = useRef<HTMLVideoElement>(null);
  const [near, setNear] = useState(false);
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) setNear(true);
        const v = preview.current;
        if (!v || reduce) return;
        if (e.intersectionRatio > 0.25 && !open) v.play().catch(() => {});
        else v.pause();
      },
      { rootMargin: "300px 0px", threshold: [0, 0.25, 0.6] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduce, open]);

  const close = useCallback(() => setOpen(false), []);

  return (
    <section id="trailer" aria-labelledby="trailer-title" className="px-4 py-20 sm:px-6 sm:py-28">
      <div className="mx-auto max-w-[1240px]">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="eyebrow">
              <span className="text-gold">✦</span> {heading.eyebrow}
            </p>
            <h2
              id="trailer-title"
              className="mt-5 font-display text-[clamp(2.2rem,5.5vw,4.6rem)] font-medium leading-[1] tracking-[-0.025em] text-cream"
            >
              <Headline h={heading} />
            </h2>
          </div>
          {heading.body && <p className="max-w-sm leading-relaxed text-muted">{heading.body}</p>}
        </div>

        <button
          ref={box}
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Play the SkyHaze trailer with sound"
          className="hairline group relative mt-12 block aspect-video w-full overflow-hidden rounded-[2rem] bg-surface text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold"
        >
          <video
            ref={preview}
            className="absolute inset-0 size-full object-cover transition-transform duration-[1.2s] ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-[1.02]"
            poster={trailer.poster}
            muted
            loop
            playsInline
            preload="none"
            aria-hidden
            tabIndex={-1}
          >
            {near && <source src={trailer.preview} type="video/mp4" />}
          </video>
          <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/10 to-transparent" />
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="bg-foil flex size-20 items-center justify-center rounded-full text-ink shadow-[0_10px_50px_-10px_rgba(212,169,79,0.8)] transition-transform duration-500 group-hover:scale-110 sm:size-24">
              <svg viewBox="0 0 24 24" className="ml-1 size-7 sm:size-8" aria-hidden>
                <path d="M7 4.5v15l12-7.5z" fill="currentColor" />
              </svg>
            </span>
          </span>
          <span className="absolute inset-x-0 bottom-0 flex items-end justify-between p-5 sm:p-7">
            <span className="eyebrow !text-cream/85">Watch with sound</span>
            <span className="eyebrow">1:39</span>
          </span>
        </button>
      </div>

      <Modal open={open} onClose={close} label={trailer.title} className="max-w-[1200px] !overflow-hidden bg-black p-0">
        <CloseButton onClick={close} className="absolute top-3 right-3 z-10" />
        <video className="block aspect-video w-full bg-black" controls autoPlay playsInline poster={trailer.poster} data-autofocus>
          <source src={trailer.webm} type="video/webm" />
          <source src={trailer.mp4} type="video/mp4" />
          Your browser can’t play this video. <a href={trailer.mp4}>Download the trailer</a>.
        </video>
      </Modal>
    </section>
  );
}
