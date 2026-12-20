"use client";

import { LogoLockup } from "@/components/brand/Logo";
import { LetsTalkButton } from "@/components/ui/Buttons";
import { formatTime, useNow } from "@/components/ui/Clock";
import { cta as defaultCta, founders as defaultFounders, nav as siteNav, site, type Founder, type NavItem } from "@/content/site";

/** Minutes between two time zones at a given instant (b - a). */
function offsetMinutes(d: Date, a: string, b: string) {
  const at = (tz: string) => {
    const p = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(d);
    const g = (t: string) => +p.find((x) => x.type === t)!.value;
    return Date.UTC(g("year"), g("month") - 1, g("day"), g("hour"), g("minute"));
  };
  return Math.round((at(b) - at(a)) / 60000);
}

function diffLabel(min: number) {
  if (min === 0) return "on the same time as you";
  const h = Math.floor(Math.abs(min) / 60);
  const m = Math.abs(min) % 60;
  const span = `${h ? `${h} h` : ""}${h && m ? " " : ""}${m ? `${m} min` : ""}`;
  return min > 0 ? `${span} ahead of you` : `${span} behind you`;
}

export function Contact({ cta = defaultCta, status = site.status }: { cta?: { headline: string }; status?: string | null }) {
  const now = useNow(1000);
  const visitorTz = typeof Intl !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone : site.timeZone;
  const offset = now ? offsetMinutes(now, visitorTz, site.timeZone) : 0;
  const hour = now ? +new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: site.timeZone }).format(now) : 12;
  const awake = hour >= 9 && hour < 22;

  const words = cta.headline.split(" ");
  const tail = words.slice(-2).join(" ");
  const head = words.slice(0, -2).join(" ");

  return (
      <section id="contact" aria-labelledby="contact-title" className="relative overflow-hidden px-4 pt-24 pb-20 sm:px-6 sm:pt-32">
        <div aria-hidden className="pointer-events-none absolute top-1/3 left-1/2 size-[46rem] -translate-x-1/2 rounded-full bg-gold/[0.07] blur-3xl" />
        <div className="relative mx-auto max-w-[1240px]">
          {status !== null && (
            <p className="eyebrow">
              <span className="text-gold">✦</span> {status}
            </p>
          )}
          <h2
            id="contact-title"
            className="mt-6 max-w-[18ch] font-display text-[clamp(2.6rem,7.5vw,6.8rem)] font-medium leading-[0.95] tracking-[-0.03em] text-cream"
          >
            {head} <span className="text-foil foil-drift">{tail}</span>
          </h2>

          <div className="mt-10 flex flex-wrap items-center gap-4">
            <LetsTalkButton size="lg" label="Book a free 30-min call" />
            <a href={`mailto:${site.email}`} className="h-14 content-center rounded-full text-cream underline sm:px-4 decoration-gold/40 underline-offset-4 transition-colors hover:text-gold-light">
              {site.email}
            </a>
          </div>

          <div className="mt-20 grid gap-4 border-t border-line pt-10 md:grid-cols-[1.4fr_1fr]">
            <div>
              <p className="eyebrow">In {site.location}</p>
              <p className="mt-2 font-mono text-[clamp(3.4rem,11vw,8.5rem)] leading-none font-light tracking-[-0.04em] tabular-nums" suppressHydrationWarning>
                <span className="text-foil">{now ? formatTime(now, site.timeZone, true) : "--:--:--"}</span>
              </p>
              <p className="mt-3 flex items-center gap-2 text-sm text-muted">
                <span className={`size-1.5 rounded-full ${awake ? "bg-gold-light" : "bg-muted/60"}`} aria-hidden />
                {now ? (awake ? "Studio hours: we usually reply the same day." : "It’s night in Kolkata: we’ll reply in the morning.") : " "}
              </p>
            </div>
            <div className="md:border-l md:border-line md:pl-10">
              <p className="eyebrow">Your time</p>
              <p className="mt-2 font-mono text-5xl leading-none font-light tracking-[-0.03em] text-cream tabular-nums sm:text-6xl" suppressHydrationWarning>
                {now ? formatTime(now) : "--:--"}
              </p>
              <p className="mt-3 text-sm text-muted" suppressHydrationWarning>
                {now ? `${visitorTz.replace(/_/g, " ")} · Kolkata is ${diffLabel(offset)}` : " "}
              </p>
            </div>
          </div>
        </div>
      </section>
  );
}

export function Footer({ founders = defaultFounders, nav = siteNav }: { founders?: Founder[]; nav?: readonly NavItem[] }) {
  const now = useNow(60000);
  return (
      <footer className="px-4 pt-12 pb-4 sm:px-6 sm:pb-6">
        <div className="hairline frost mx-auto max-w-[1240px] rounded-[2rem] p-7 sm:p-10">
        <div className="mx-auto grid max-w-[1240px] gap-10 md:grid-cols-[1.2fr_1fr_1fr]">
          <div>
            <LogoLockup className="text-base" />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted">{site.description}</p>
          </div>
          <nav aria-label="Footer">
            <p className="eyebrow">Explore</p>
            <ul className="mt-4 grid grid-cols-2 gap-2 text-sm">
              {nav.filter((n) => !n.hidden).map((n) => (
                <li key={n.href}>
                  <a href={n.href} className="text-cream/80 transition-colors hover:text-gold-light">
                    {n.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div>
            <p className="eyebrow">Contact</p>
            <ul className="mt-4 grid gap-2 text-sm">
              <li>
                <a href={`mailto:${site.email}`} className="break-all text-cream/80 hover:text-gold-light">
                  {site.email}
                </a>
              </li>
              {founders.flatMap((f) =>
                f.socials.map((s) => (
                  <li key={s.href}>
                    <a href={s.href} target="_blank" rel="noopener noreferrer" className="text-cream/80 hover:text-gold-light">
                      {f.firstName} · {s.label}
                    </a>
                  </li>
                )),
              )}
              {site.socials.map((s) => (
                <li key={s.href}>
                  <a href={s.href} target="_blank" rel="noopener noreferrer" className="text-cream/80 hover:text-gold-light">
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <p className="mx-auto mt-12 max-w-[1240px] border-t border-line pt-8 text-sm leading-relaxed text-muted sm:text-base">
          {site.name} is a registered MSME under the Government of India&apos;s Udyam scheme. Udyam Registration No.{" "}
          <span className="whitespace-nowrap text-cream/80">{site.udyam}</span>
        </p>
        <div className="mx-auto mt-4 flex max-w-[1240px] flex-wrap justify-between gap-3 border-t border-line pt-6 text-xs text-muted">
          <p suppressHydrationWarning>
            © {now ? now.getFullYear() : ""} {site.name}. {site.location}.
          </p>
          <p>Designed and built by the founders.</p>
        </div>
        </div>
      </footer>
  );
}
