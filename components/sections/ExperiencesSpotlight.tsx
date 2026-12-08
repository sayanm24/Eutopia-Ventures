import Link from "next/link";
import type { ExperiencesContent } from "@/lib/content-schema";

/** Home card that leads to /experiences. Text is admin-editable (Content → EUTOPIA Experiences → Home page card). */
export function ExperiencesSpotlight({ spotlight }: { spotlight: ExperiencesContent["spotlight"] }) {
  return (
    <section id="experiences-spotlight" aria-labelledby="experiences-spotlight-title" className="px-4 pt-24 sm:px-6 sm:pt-32">
      <Link
        href="/experiences"
        className="group hairline relative mx-auto block max-w-[1240px] overflow-hidden rounded-[2rem] bg-surface p-8 transition-colors hover:bg-surface/80 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold sm:p-12"
      >
        <div aria-hidden className="pointer-events-none absolute -top-24 -right-24 size-[28rem] rounded-full bg-[#6B1E3A]/40 blur-3xl" />
        <div className="relative">
          <p className="eyebrow">
            <span className="text-gold">✦</span> {spotlight.eyebrow}
          </p>
          <h2
            id="experiences-spotlight-title"
            className="mt-5 max-w-[20ch] font-display text-[clamp(2rem,5vw,4.2rem)] font-medium leading-[1] tracking-[-0.025em] text-cream"
          >
            {spotlight.headline}
          </h2>
          <p className="mt-5 max-w-xl leading-relaxed text-muted">{spotlight.body}</p>
          <span className="mt-8 inline-flex min-h-11 items-center gap-2 font-medium text-gold-light">
            {spotlight.linkLabel}
            <span aria-hidden className="transition-transform duration-300 group-hover:translate-x-1">
              →
            </span>
          </span>
        </div>
      </Link>
    </section>
  );
}
