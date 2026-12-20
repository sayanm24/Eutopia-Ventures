import { Reveal } from "@/components/ui/Reveal";
import { Headline } from "@/components/sections/Headline";
import { sectionHeadings, whyUs as defaultItems, type SectionHeading } from "@/content/site";

const icons = [
  // code brackets with a slim pencil as the slash: founders who design and code
  <g key="0">
    <path d="M7 7l-5 5 5 5M17 7l5 5-5 5" />
    <path d="M13.5 6.5l2 2L10 15l-2.6.6.6-2.6zM12 8l2 2" />
  </g>,
  // phone with a tap ring on its screen: working prototypes on your device
  <g key="1">
    <rect x="6" y="2" width="12" height="20" rx="2.5" />
    <circle cx="12" cy="11" r="1.6" />
    <path d="M8.8 11a3.2 3.2 0 013.2-3.2M10 18h4" />
  </g>,
  // two overlapping speech bubbles: talk to the founders directly
  <g key="2">
    <path d="M3 5.5A1.5 1.5 0 014.5 4h9A1.5 1.5 0 0115 5.5v6a1.5 1.5 0 01-1.5 1.5H8l-3 3v-3h-.5A1.5 1.5 0 013 11.5z" />
    <path d="M15 9h4.5a1.5 1.5 0 011.5 1.5v6a1.5 1.5 0 01-1.5 1.5H19v3l-3-3h-5a1.5 1.5 0 01-1.5-1.5V13" />
  </g>,
  // three-node workflow, last node checked: fast, human-reviewed
  <g key="3">
    <circle cx="4.5" cy="12" r="2" />
    <circle cx="11" cy="12" r="2" />
    <circle cx="18" cy="12" r="4" />
    <path d="M6.5 12h2.5M13 12h1M16 12l1.5 1.5L20 10.5" />
  </g>,
];

export function WhyUs({ heading = sectionHeadings.whyUs, items = defaultItems }: { heading?: SectionHeading; items?: readonly { title: string; body: string }[] }) {
  return (
    <section id="about" aria-labelledby="why-title" className="px-4 py-24 sm:px-6 sm:py-32">
      <div className="mx-auto grid max-w-[1240px] gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
        <div className="lg:sticky lg:top-20 lg:self-start">
          <p className="eyebrow">
            <span className="text-gold">✦</span> {heading.eyebrow}
          </p>
          <h2
            id="why-title"
            className="mt-5 max-w-[13ch] font-display text-[clamp(2.2rem,5.5vw,4.6rem)] font-medium leading-[1] tracking-[-0.025em] text-cream"
          >
            <Headline h={heading} />
          </h2>
          {heading.body && <p className="mt-6 max-w-md leading-relaxed text-muted">{heading.body}</p>}
        </div>

        <ol className="grid gap-4 sm:grid-cols-2">
          {items.map((item, i) => (
            <Reveal as="li" key={`${i}-${item.title}`} delay={i * 0.08}>
              <div className="hairline group h-full rounded-[1.5rem] frost p-7 transition-colors duration-500 hover:bg-white/[0.06] sm:p-8">
                <div className="flex items-center justify-between">
                  <span className="flex size-12 items-center justify-center rounded-full border border-gold/60 text-gold-light transition-[border-color,box-shadow] duration-500 group-hover:border-gold-light group-hover:shadow-[inset_0_0_12px_color-mix(in_oklab,var(--color-gold)_20%,transparent)]">
                    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round" aria-hidden>
                      {icons[i % icons.length]}
                    </svg>
                  </span>
                  <span className="eyebrow">0{i + 1}</span>
                </div>
                <h3 className="mt-10 font-display text-2xl font-medium tracking-[-0.01em] text-cream">{item.title}</h3>
                <p className="mt-3 leading-relaxed text-muted">{item.body}</p>
              </div>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}
