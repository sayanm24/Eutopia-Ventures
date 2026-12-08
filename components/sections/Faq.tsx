"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useId, useState } from "react";
import { Headline } from "@/components/sections/Headline";
import { faq as defaultFaq, sectionHeadings, site, type FaqItem, type SectionHeading } from "@/content/site";


export function Faq({ faq = defaultFaq, heading = sectionHeadings.faq }: { faq?: FaqItem[]; heading?: SectionHeading }) {
  // Unanswered (TODO) questions only show in development, so they never reach visitors.
  const items = faq.filter((f) => !f.todo || process.env.NODE_ENV !== "production");
  const [open, setOpen] = useState<number | null>(0);
  const uid = useId();

  return (
    <section id="faq" aria-labelledby="faq-title" className="px-4 py-24 sm:px-6 sm:py-32">
      <div className="mx-auto grid max-w-[1240px] gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
        <div className="lg:sticky lg:top-20 lg:self-start">
          <p className="eyebrow">
            <span className="text-gold">✦</span> {heading.eyebrow}
          </p>
          <h2
            id="faq-title"
            className="mt-5 font-display text-[clamp(2.2rem,5.5vw,4.6rem)] font-medium leading-[1] tracking-[-0.025em] text-cream"
          >
            <Headline h={heading} />
          </h2>
          <p className="mt-6 max-w-sm leading-relaxed text-muted">
            Something else on your mind? Write to{" "}
            <a href={`mailto:${site.email}`} className="inline-block text-cream underline decoration-gold/40 underline-offset-4 hover:text-gold-light">
              {site.email}
            </a>
            .
          </p>
        </div>

        <ul className="border-t border-line">
          {items.map((item, i) => {
            const isOpen = open === i;
            const btn = `${uid}-q${i}`;
            const panel = `${uid}-a${i}`;
            return (
              <li key={item.q} className="border-b border-line">
                <h3>
                  <button
                    id={btn}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panel}
                    onClick={() => setOpen(isOpen ? null : i)}
                    className="group flex w-full items-center justify-between gap-6 py-6 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold"
                  >
                    <span className={`font-display text-xl font-medium tracking-[-0.01em] transition-colors sm:text-2xl ${isOpen ? "text-gold-light" : "text-cream group-hover:text-gold-light"}`}>
                      {item.q}
                      {item.todo && <span className="ml-3 rounded border border-dashed border-gold/50 px-1.5 align-middle font-mono text-[0.65rem] text-gold">TODO</span>}
                    </span>
                    <span
                      aria-hidden
                      className={`relative flex size-9 shrink-0 items-center justify-center rounded-full border transition-colors ${isOpen ? "border-gold/60" : "border-line"}`}
                    >
                      <span className="absolute h-px w-3.5 bg-gold-light" />
                      <motion.span className="absolute h-3.5 w-px bg-gold-light" animate={{ scaleY: isOpen ? 0 : 1 }} transition={{ duration: 0.3 }} />
                    </span>
                  </button>
                </h3>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      id={panel}
                      role="region"
                      aria-labelledby={btn}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <p className="max-w-2xl pb-7 leading-relaxed text-muted">{item.a}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
