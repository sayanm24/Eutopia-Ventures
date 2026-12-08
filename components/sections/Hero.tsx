import { StudioScene } from "@/components/hero/StudioScene";
import { LetsTalkButton } from "@/components/ui/Buttons";
import { hero as defaultHero } from "@/content/site";
import type { ShownWork } from "@/lib/visibility-schema";


export function Hero({ hero = defaultHero, works, card }: { hero?: { eyebrow: string; headline: string; subtitle: string }; works?: ShownWork[]; card?: React.ReactNode }) {
  // Split the headline so the last two words get the foil treatment.
  const words = hero.headline.split(" ");
  const head = words.slice(0, -2).join(" ");
  const tail = words.slice(-2).join(" ");

  return (
    <section id="home" className="relative px-4 pt-28 sm:px-6 sm:pt-32 lg:pt-20">
      <div className="mx-auto max-w-[1240px]">
        <div className={card ? "xl:grid xl:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] xl:items-center xl:gap-x-10" : undefined}>
        <div className={card ? "@container xl:col-start-1 xl:row-start-1" : undefined}>
        <p
          style={{ "--rise-y": "12px", animationDelay: "0s" } as React.CSSProperties}
          className="rise eyebrow"
        >
          {hero.eyebrow}
        </p>

        <h1
          style={{ "--rise-y": "28px", animationDelay: "0.08s" } as React.CSSProperties}
          className={`rise mt-5 max-w-[14ch] font-display ${
            card ? "text-[clamp(2.6rem,11cqi,6.4rem)]" : "text-[clamp(2.6rem,7vw,6.4rem)]"
          } font-medium leading-[0.98] tracking-[-0.025em] text-cream`}
        >
          {head} <span className="text-foil foil-drift">{tail}</span>
        </h1>
        </div>

        <div className={`mt-8 flex flex-col gap-8 md:flex-row md:items-end md:justify-between ${card ? "xl:contents" : ""}`}>
          <p
          style={{ "--rise-y": "16px", animationDelay: "0.2s" } as React.CSSProperties}
          className={`rise max-w-xl text-lg leading-relaxed text-muted ${card ? "xl:col-start-1 xl:row-start-2 xl:mt-8" : ""}`}
          >
            {hero.subtitle}
          </p>
          <div
          style={{ "--rise-y": "16px", animationDelay: "0.3s" } as React.CSSProperties}
          className={`rise flex flex-wrap items-center gap-3 md:shrink-0 md:flex-nowrap ${card ? "xl:col-start-2 xl:row-start-2 xl:mt-6 xl:justify-center xl:self-start" : ""}`}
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

        {card && (
          <div
            style={{ "--rise-y": "24px", animationDelay: "0.25s" } as React.CSSProperties}
            className="rise mx-auto mt-12 w-full max-w-md xl:col-start-2 xl:row-start-1 xl:mt-0 xl:max-w-none"
          >
            {card}
          </div>
        )}
        </div>

        <div
          style={{ "--rise-y": "40px", animationDelay: "0.35s" } as React.CSSProperties}
          className="rise hairline relative mt-14 overflow-hidden rounded-[2rem] bg-surface shadow-[0_40px_120px_-40px_rgba(212,169,79,0.25)]"
        >
          <StudioScene works={works} />
        </div>
      </div>
    </section>
  );
}
