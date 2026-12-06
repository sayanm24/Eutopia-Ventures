import { StudioScene } from "@/components/hero/StudioScene";
import { LetsTalkButton } from "@/components/ui/Buttons";
import { TimeIn } from "@/components/ui/Clock";
import { hero, site } from "@/content/site";


export function Hero() {
  // Split the headline so the last two words get the foil treatment.
  const words = hero.headline.split(" ");
  const head = words.slice(0, -2).join(" ");
  const tail = words.slice(-2).join(" ");

  return (
    <section id="home" className="relative px-4 pt-32 sm:px-6 sm:pt-40">
      <div className="mx-auto max-w-[1240px]">
        <p
          style={{ "--rise-y": "12px", animationDelay: "0s" } as React.CSSProperties}
          className="rise eyebrow"
        >
          {hero.eyebrow}
        </p>

        <h1
          style={{ "--rise-y": "28px", animationDelay: "0.08s" } as React.CSSProperties}
          className="rise mt-5 max-w-[14ch] font-display text-[clamp(2.6rem,7vw,6.4rem)] font-medium leading-[0.98] tracking-[-0.025em] text-cream"
        >
          {head} <span className="text-foil foil-drift">{tail}</span>
        </h1>

        <div className="mt-8 flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <p
          style={{ "--rise-y": "16px", animationDelay: "0.2s" } as React.CSSProperties}
          className="rise max-w-xl text-lg leading-relaxed text-muted"
          >
            {hero.subtitle}
          </p>
          <div
          style={{ "--rise-y": "16px", animationDelay: "0.3s" } as React.CSSProperties}
          className="rise flex flex-wrap items-center gap-3"
          >
            <LetsTalkButton size="lg" />
            <a
              href="#works"
              className="group inline-flex h-14 items-center gap-2 rounded-full px-6 text-cream transition-colors hover:text-gold-light"
            >
              See our work
              <span aria-hidden className="transition-transform duration-300 group-hover:translate-y-0.5">↓</span>
            </a>
          </div>
        </div>

        <div
          style={{ "--rise-y": "40px", animationDelay: "0.35s" } as React.CSSProperties}
          className="rise hairline relative mt-14 overflow-hidden rounded-[2rem] bg-surface shadow-[0_40px_120px_-40px_rgba(212,169,79,0.25)]"
        >
          <StudioScene className="aspect-[4/5] w-full sm:aspect-[16/10] lg:aspect-[1200/720]" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 bg-gradient-to-t from-ink/90 via-ink/40 to-transparent p-5 pt-16 sm:p-7">
            <p className="eyebrow hidden !text-cream/80 sm:block">
              <span className="text-gold">●</span> Live from the studio
            </p>
            <p className="eyebrow">
              {site.location.split(",")[0]} · <TimeIn timeZone={site.timeZone} suffix="IST" className="text-gold-light" />
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
