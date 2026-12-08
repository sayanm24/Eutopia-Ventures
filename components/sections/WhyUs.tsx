import { Reveal } from "@/components/ui/Reveal";
import { Headline } from "@/components/sections/Headline";
import { sectionHeadings, whyUs as defaultItems, type SectionHeading } from "@/content/site";

const icons = [
  // pen + bracket: design and code
  <path key="0" d="M5 19l4-1 9-9-3-3-9 9-1 4zM14 7l3 3M3 4l-2 2 2 2M21 16l2 2-2 2" />,
  // cursor on a screen: working prototype
  <path key="1" d="M3 5h18v11H3zM8 20h8M12 16v4M11 8l5 3-2 .6L13 14z" />,
  // two people: founders direct
  <path key="2" d="M8 11a3 3 0 100-6 3 3 0 000 6zM16 11a3 3 0 100-6 3 3 0 000 6zM2 20c.6-3 3-5 6-5s5.4 2 6 5M14.5 15.2c.5-.1 1-.2 1.5-.2 3 0 5.4 2 6 5" />,
  // sparkle: AI-assisted
  <path key="3" d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.7 1.8 1.8.7-1.8.7L19 21l-.7-1.8-1.8-.7 1.8-.7z" />,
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
              <div className="hairline group h-full rounded-[1.5rem] bg-surface p-7 transition-colors duration-500 hover:bg-surface-2 sm:p-8">
                <div className="flex items-center justify-between">
                  <span className="flex size-12 items-center justify-center rounded-full border border-line text-gold-light transition-colors duration-500 group-hover:border-gold/60">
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
