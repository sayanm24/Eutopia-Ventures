"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";
import type { Announcement as A } from "@/lib/content-schema";

const TYPE_MS = 45; // per character

/** The two announcement actions: book a call (founder picker) and email us. */
export function AnnounceActions({ a, email, className = "" }: { a: A; email: string; className?: string }) {
  const mail = `mailto:${email}?subject=${encodeURIComponent(a.emailSubject)}`;
  const base =
    "sheen inline-flex h-11 items-center justify-center rounded-full px-5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold";
  return (
    <div className={`flex flex-wrap gap-3 ${className}`}>
      <Link href="/book" className={`${base} bg-foil text-ink`}>
        {a.bookLabel}
      </Link>
      <a href={mail} className={`${base} border border-line text-cream hover:border-gold/60 hover:text-gold-light`}>
        {a.emailLabel}
      </a>
    </div>
  );
}

/**
 * Announcement box at the top of the page. Timeline: headline types out (blinking gold caret),
 * then the body fades in, then the buttons. Screen readers get the full headline via aria-label.
 */
export function TopBanner({ a, email }: { a: A; email: string }) {
  const reduced = useReducedMotion();
  const full = a.headline;
  const [typed, setTyped] = useState(0);
  const count = reduced ? full.length : Math.min(typed, full.length);
  const done = count >= full.length;

  useEffect(() => {
    if (reduced) return;
    let i = 0;
    const id = window.setInterval(() => {
      i += 1;
      setTyped(i);
      if (i >= full.length) window.clearInterval(id);
    }, TYPE_MS);
    return () => window.clearInterval(id);
  }, [full, reduced]);

  return (
    <section aria-label="Announcement" className="px-4 pt-6 sm:px-6 sm:pt-8">
      <div className="hairline relative mx-auto max-w-[1240px] overflow-hidden rounded-3xl bg-surface p-7 sm:p-10">
        <div aria-hidden className="pointer-events-none absolute -top-32 -right-16 size-[22rem] rounded-full bg-gold/10 blur-3xl" />
        <div className="relative">
          <h2
            aria-label={full}
            className="font-display text-[clamp(1.6rem,3.6vw,2.8rem)] leading-[1.05] font-medium tracking-[-0.02em]"
          >
            <span aria-hidden className="text-foil">
              {full.slice(0, count)}
            </span>
            {/* invisible remainder keeps the final line breaks, so nothing jumps while typing */}
            <span aria-hidden className="relative">
              <motion.span
                aria-hidden
                className="absolute top-[0.12em] -left-px inline-block h-[0.9em] w-[3px] rounded-full bg-gold"
                animate={reduced ? { opacity: done ? 0 : 1 } : { opacity: [1, 1, 0, 0] }}
                transition={reduced ? { duration: 0 } : { duration: 1, repeat: Infinity, times: [0, 0.5, 0.5, 1], ease: "linear" }}
              />
              <span className="invisible">{full.slice(count)}</span>
            </span>
          </h2>
          <motion.p
            initial={false}
            animate={done ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
            transition={{ duration: reduced ? 0 : 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="mt-4 max-w-2xl leading-relaxed text-muted"
          >
            {a.body}
          </motion.p>
          <motion.div
            initial={false}
            animate={done ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
            transition={{ duration: reduced ? 0 : 0.6, delay: reduced ? 0 : 0.35, ease: [0.22, 1, 0.36, 1] }}
            // hidden actions stay out of the tab order until they appear
            inert={!done}
          >
            <AnnounceActions a={a} email={email} className="mt-6" />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
