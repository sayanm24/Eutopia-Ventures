import Image from "next/image";
import { LetsTalkButton } from "@/components/ui/Buttons";
import { WisteriaButton, WisteriaTrigger } from "@/components/anime/WisteriaTrigger";
import { SakuraFall } from "@/components/ui/SakuraFall";
import { site } from "@/content/site";
import type { ExperiencesContent, TitleBody } from "@/lib/content-schema";

/** /experiences page sections. All text comes from the admin Content editor (defaults in content/site.ts). */

export function ExperiencesIntro({ content }: { content: Pick<ExperiencesContent, "eyebrow" | "headline" | "intro"> }) {
  return (
    <section id="home" aria-labelledby="experiences-title" className="relative overflow-hidden px-4 pt-16 pb-12 sm:px-6 sm:pt-20 lg:pt-28">
      {/* The glow is taller than the section: fade it out above the bottom edge, or overflow-hidden cuts it in a hard line */}
      <div aria-hidden className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,black_45%,transparent)]">
        <div className="absolute -top-40 left-1/2 size-[50rem] -translate-x-1/2 rounded-full bg-[#6B1E3A]/30 blur-3xl" />
      </div>
      <div className="relative mx-auto max-w-[1240px]">
        <p className="eyebrow">
          <span className="text-gold">✦</span> {content.eyebrow}
        </p>
        <h1
          id="experiences-title"
          className="mt-6 max-w-[18ch] font-display text-[clamp(2.6rem,7vw,6.2rem)] font-medium leading-[0.95] tracking-[-0.03em] text-cream"
        >
          {content.headline}
        </h1>
        <p className="mt-8 max-w-2xl text-lg leading-relaxed text-muted">{content.intro}</p>
      </div>
    </section>
  );
}

export function ExperienceBlock({ id, index, block }: { id: "screenings" | "meetups" | "merch"; index: number; block: TitleBody }) {
  const card = (
    <div className="hairline relative mx-auto grid max-w-[1240px] gap-6 overflow-hidden rounded-[2rem] tile p-8 sm:grid-cols-[auto_1fr] sm:gap-12 sm:p-12">
      {/* Card 03 (anime conventions & fandom expos): falling cherry blossoms on hover */}
      {id === "meetups" && <SakuraFall />}
      <span aria-hidden className="text-foil font-mono text-sm tracking-[0.2em]">
        {String(index).padStart(2, "0")}
      </span>
      <div>
        <h2 id={`${id}-title`} className="font-display text-[clamp(1.8rem,4vw,3.2rem)] font-medium leading-[1.05] tracking-[-0.02em] text-cream">
          {block.title}
        </h2>
        <p className="mt-4 max-w-2xl leading-relaxed text-muted">{block.body}</p>
        {id === "meetups" && <WisteriaButton className="mt-6" />}
      </div>
    </div>
  );
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="px-4 pt-6 sm:px-6">
      {id === "meetups" ? <WisteriaTrigger>{card}</WisteriaTrigger> : card}
    </section>
  );
}

/** Photo of the in-theatre merch showcase setup, after the three experience cards. */
export function ExperiencesShowcase() {
  return (
    <section id="showcase" aria-label="In-theatre merch showcase" className="px-4 pt-6 sm:px-6">
      <figure className="hairline mx-auto max-w-[1240px] overflow-hidden rounded-[2rem] tile">
        <Image
          src="/media/experiences/merch-showcase.jpg"
          alt="EUTOPIA Experiences merch table in a cinema lobby: lit rack of printed tees, boxed action figures, keychains and QR order stands beside an EUTOPIA Experiences banner"
          width={2400}
          height={1438}
          sizes="(min-width: 1290px) 1240px, calc(100vw - 2rem)"
          className="h-auto w-full"
        />
      </figure>
    </section>
  );
}

export function ExperiencesCta({ cta }: { cta: ExperiencesContent["cta"] }) {
  return (
    <section id="experiences-cta" aria-labelledby="experiences-cta-title" className="px-4 pt-24 pb-20 sm:px-6 sm:pt-32">
      <div className="mx-auto max-w-[1240px]">
        <h2
          id="experiences-cta-title"
          className="max-w-[18ch] font-display text-[clamp(2.2rem,6vw,5rem)] font-medium leading-[0.95] tracking-[-0.03em] text-cream"
        >
          {cta.headline}
        </h2>
        <p className="mt-6 max-w-xl leading-relaxed text-muted">{cta.body}</p>
        <div className="mt-10 flex flex-wrap items-center gap-4">
          <LetsTalkButton size="lg" />
          <a href={`mailto:${site.email}`} className="h-14 content-center rounded-full px-4 text-cream underline decoration-gold/40 underline-offset-4 transition-colors hover:text-gold-light">
            {site.email}
          </a>
        </div>
      </div>
    </section>
  );
}
