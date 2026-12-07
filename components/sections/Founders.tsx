import Image from "next/image";
import { LetsTalkButton } from "@/components/ui/Buttons";
import { QrCode } from "@/components/ui/QrCode";
import { Reveal } from "@/components/ui/Reveal";
import { founders as defaultFounders, type Founder } from "@/content/site";

const initials = (name: string) =>
  name
    .split(" ")
    .map((p) => p[0])
    .join("");

/** LinkedIn and GitHub links show as scannable QR codes; the rest stay text links. */
const isQr = (s: { href: string }) => /(^|\.)(linkedin|github)\.com$/i.test(safeHost(s.href));
function safeHost(href: string) {
  try {
    return new URL(href).hostname;
  } catch {
    return "";
  }
}

/** Brand marks (24×24 paths) drawn in the centre of each QR code. */
const LINKEDIN_PATH =
  "M20.45 20.45h-3.56v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z";
const GITHUB_PATH =
  "M12 .3a12 12 0 0 0-3.8 23.38c.6.12.83-.26.83-.57v-2.23c-3.34.73-4.03-1.42-4.03-1.42-.55-1.39-1.33-1.76-1.33-1.76-1.09-.74.08-.73.08-.73 1.2.09 1.84 1.24 1.84 1.24 1.07 1.83 2.81 1.3 3.5 1 .1-.78.42-1.3.76-1.6-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.14-.3-.54-1.52.1-3.18 0 0 1-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.28-1.55 3.29-1.23 3.29-1.23.64 1.66.24 2.88.12 3.18.77.84 1.23 1.91 1.23 3.22 0 4.61-2.8 5.63-5.48 5.92.42.36.81 1.1.81 2.22v3.29c0 .32.22.7.83.58A12 12 0 0 0 12 .3";
const brandPath = (href: string) => (/linkedin/i.test(safeHost(href)) ? LINKEDIN_PATH : GITHUB_PATH);

export function Founders({ founders = defaultFounders }: { founders?: Founder[] }) {
  return (
    <section aria-labelledby="founders-title" className="px-4 py-24 sm:px-6 sm:py-32">
      <div className="mx-auto max-w-[1240px]">
        <p className="eyebrow">
          <span className="text-gold">✦</span> The founders
        </p>
        <h2
          id="founders-title"
          className="mt-5 max-w-[16ch] font-display text-[clamp(2.2rem,5.5vw,4.6rem)] font-medium leading-[1] tracking-[-0.025em] text-cream"
        >
          The two people <span className="text-foil">you’ll work with</span>
        </h2>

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
                    {f.socials.some(isQr) && (
                      <ul className="flex gap-2">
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
                {f.bio && <p className="relative mt-4 max-w-md leading-relaxed text-muted">{f.bio}</p>}

                <div className="relative mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
                  {f.socials.some((s) => !isQr(s)) ? (
                    <ul className="flex flex-wrap gap-x-5 gap-y-2">
                      {f.socials.filter((s) => !isQr(s)).map((s) => (
                        <li key={s.href}>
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
