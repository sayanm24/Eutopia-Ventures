import Link from "next/link";
import { studioCard as defaultCard } from "@/content/site";
import type { StudioCardContent } from "@/lib/content-schema";

/** Home card that leads to /studio. Text is admin-editable (defaults: `studioCard` in content/site.ts). */
export function StudioCard({ studioCard = defaultCard }: { studioCard?: StudioCardContent }) {
  return (
    <section id="studio-card" aria-labelledby="studio-card-title" className="px-4 pt-6 sm:px-6 sm:pt-8">
      <Link
        href="/studio"
        className="group hairline relative mx-auto block max-w-[1240px] overflow-hidden rounded-[2rem] bg-surface p-8 transition-colors hover:bg-surface/80 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold sm:p-12"
      >
        <div aria-hidden className="pointer-events-none absolute -bottom-24 -left-24 size-[28rem] rounded-full bg-gold/[0.08] blur-3xl" />
        <div className="relative">
          <p className="eyebrow">
            <span className="text-gold">✦</span> {studioCard.eyebrow}
          </p>
          <h2
            id="studio-card-title"
            className="mt-5 max-w-[20ch] font-display text-[clamp(2rem,5vw,4.2rem)] font-medium leading-[1] tracking-[-0.025em] text-cream"
          >
            {studioCard.headline}
          </h2>
          <p className="mt-5 max-w-xl leading-relaxed text-muted">{studioCard.body}</p>
          <span className="mt-8 inline-flex min-h-11 items-center gap-2 font-medium text-gold-light">
            {studioCard.linkLabel}
            <span aria-hidden className="transition-transform duration-300 group-hover:translate-x-1">
              →
            </span>
          </span>
        </div>
      </Link>
    </section>
  );
}
