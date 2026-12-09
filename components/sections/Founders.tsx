import Image from "next/image";
import { LetsTalkButton } from "@/components/ui/Buttons";
import { GITHUB_PATH, LINKEDIN_PATH, socialIcon } from "@/components/ui/BrandIcons";
import { QrCode } from "@/components/ui/QrCode";
import { Reveal } from "@/components/ui/Reveal";
import { Headline } from "@/components/sections/Headline";
import { founders as defaultFounders, sectionHeadings, type Founder, type SectionHeading } from "@/content/site";
import { isTodoText } from "@/lib/content-schema";

const initials = (name: string) =>
  name
    .split(" ")
    .map((p) => p[0])
    .join("");

/** Each link shows as a QR code or a text link, as picked in admin; unpicked LinkedIn/GitHub links are QR codes. */
const isQr = (s: { href: string; show?: "qr" | "word" }) =>
  s.show ? s.show === "qr" :/(^|\.)(linkedin|github)\.com$/i.test(safeHost(s.href));
function safeHost(href: string) {
  try {
    return new URL(href).hostname;
  } catch {
    return "";
  }
}

/** Brand marks (24×24 paths) drawn in the centre of each QR code. */
const brandPath = (href: string) => (/linkedin/i.test(safeHost(href)) ? LINKEDIN_PATH : GITHUB_PATH);

export function Founders({ founders = defaultFounders, heading = sectionHeadings.founders }: { founders?: Founder[]; heading?: SectionHeading }) {
  return (
    <section id="founders" aria-labelledby="founders-title" className="px-4 py-24 sm:px-6 sm:py-32">
      <div className="mx-auto max-w-[1240px]">
        <div>
          <p className="eyebrow">
            <span className="text-gold">✦</span> {heading.eyebrow}
          </p>
          <h2
            id="founders-title"
            className="mt-5 max-w-[16ch] font-display text-[clamp(2.2rem,5.5vw,4.6rem)] font-medium leading-[1] tracking-[-0.025em] text-cream"
          >
            <Headline h={heading} />
          </h2>
        </div>

        <div className="mt-14 grid gap-5 md:grid-cols-2">
          {founders.map((f, i) => (
            <Reveal key={f.id} delay={i * 0.1}>
              <article aria-labelledby={`founder-${f.id}`} className="hairline group relative h-full overflow-hidden rounded-[2rem] bg-surface p-7 sm:p-10">
                <div
                  aria-hidden
                  className="pointer-events-none absolute -top-32 -right-32 size-80 rounded-full bg-gold/10 opacity-60 blur-3xl transition-opacity duration-700 group-hover:opacity-100"
                />
                <div className="relative flex items-start justify-between gap-6">
                  {f.photo ? (
                    <Image src={f.photo} alt={f.name} width={112} height={112} unoptimized={f.photo.startsWith("http")} className="size-24 rounded-full object-cover sm:size-28" />
                  ) : (
                    <span
                      aria-hidden
                      className="hairline flex size-24 items-center justify-center rounded-full bg-ink font-display text-4xl font-semibold tracking-[-0.04em] sm:size-28 sm:text-5xl"
                    >
                      <span className="text-foil">{initials(f.name)}</span>
                    </span>
                  )}
                  <div className="flex min-w-0 flex-col items-end gap-3">
                    <span className="eyebrow">{f.role}</span>
                    {f.socials.some((s) => socialIcon(s.href)) && (
                      <ul className="flex gap-1 md:hidden" aria-label={`${f.firstName}'s profiles`}>
                        {f.socials.filter((s) => socialIcon(s.href)).map((s) => (
                          <li key={s.href}>
                            <a
                              href={s.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`${f.firstName} on ${s.label} (opens in a new tab)`}
                              className="grid size-11 place-items-center rounded-full border border-line text-gold-light transition-colors hover:border-gold/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                            >
                              {socialIcon(s.href, "size-5")}
                            </a>
                          </li>
                        ))}
                      </ul>
                    )}
                    {f.socials.some(isQr) && (
                      <ul className="hidden gap-2 md:flex">
                        {f.socials.filter(isQr).map((s) => (
                          <li key={s.href}>
                            <a
                              href={s.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="block rounded-xl border border-line bg-ink/50 p-1.5 transition-colors hover:border-gold/50"
                            >
                              <QrCode value={s.href} logo={brandPath(s.href)} className="size-16 rounded-md sm:size-[4.5rem]" />
                              <span className="sr-only">{s.label} QR code (opens in a new tab)</span>
                            </a>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                <h3 id={`founder-${f.id}`} className="relative mt-10 font-display text-[clamp(2rem,4vw,3.2rem)] font-medium leading-none tracking-[-0.025em] text-cream">
                  {f.name}
                </h3>
                {!isTodoText(f.bio) && <p className="relative mt-4 max-w-md leading-relaxed text-muted">{f.bio}</p>}

                <div className="relative mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
                  {f.socials.some((s) => !isQr(s)) ? (
                    <ul className="flex flex-wrap gap-x-5 gap-y-2">
                      {f.socials.filter((s) => !isQr(s)).map((s) => (
                        <li key={s.href} className={socialIcon(s.href) ? "hidden md:list-item" : undefined}>
                          <a
                            href={s.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm text-cream/80 underline decoration-gold/30 underline-offset-4 transition-colors hover:text-gold-light hover:decoration-gold"
                          >
                            {s.label}
                            <span className="sr-only"> (opens in a new tab)</span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <span />
                  )}
                  <LetsTalkButton size="sm" founder={f.id} label={`Book a call with ${f.firstName}`} />
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
