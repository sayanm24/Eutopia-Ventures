import { sectionHeadings, services as defaultServices, type SectionHeading } from "@/content/site";

/**
 * Services strip: a slow marquee of what we do.
 * The marquee is decorative (aria-hidden); the real list is a <ul> that is
 * screen-reader only, and becomes the visible version under reduced motion.
 */
export function Services({ services = defaultServices, heading = sectionHeadings.services }: { services?: readonly string[]; heading?: SectionHeading }) {
  // Two copies side by side; the track moves by -50% so the loop is seamless.
  const loop = [...services, ...services];

  return (
    <section id="services" aria-labelledby="services-title" className="mt-24 border-y border-line py-10 sm:mt-32 sm:py-14">
      <div className="mx-auto flex max-w-[1240px] items-baseline justify-between gap-4 px-4 sm:px-6">
        <h2 id="services-title" className="eyebrow">
          <span className="text-gold">✦</span> {heading.eyebrow}
        </h2>
        {heading.body && <p className="eyebrow hidden sm:block">{heading.body}</p>}
      </div>

      <ul className="sr-only motion-reduce:not-sr-only motion-reduce:mx-auto motion-reduce:mt-8 motion-reduce:grid motion-reduce:max-w-[1240px] motion-reduce:gap-x-10 motion-reduce:gap-y-3 motion-reduce:px-4 sm:motion-reduce:grid-cols-2 sm:motion-reduce:px-6">
        {services.map((s) => (
          <li key={s} className="font-display text-3xl font-medium tracking-[-0.02em] text-cream sm:text-5xl">
            {s}
          </li>
        ))}
      </ul>

      <div
        aria-hidden
        className="services-marquee group mt-8 overflow-hidden motion-reduce:hidden sm:mt-10"
      >
        <div className="services-track flex w-max items-center group-hover:[animation-play-state:paused]">
          {loop.map((s, i) => (
            <span key={i} className="flex items-center">
              <span
                className={`whitespace-nowrap px-6 font-display text-[clamp(2.4rem,6.5vw,5.6rem)] font-medium leading-none tracking-[-0.025em] sm:px-10 ${
                  i % 2 ? "text-foil" : "text-cream"
                }`}
              >
                {s}
              </span>
              <span className="text-foil text-[clamp(1.2rem,2.6vw,2rem)]">✦</span>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
