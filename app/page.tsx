import { hero, services, site } from "@/content/site";

export default function Home() {
  return (
    <main id="home" className="mx-auto max-w-6xl px-6 py-32">
      <p className="eyebrow">{hero.eyebrow}</p>
      <h1 className="mt-6 font-display text-6xl font-semibold leading-[0.95] tracking-tight md:text-8xl">
        <span className="text-foil foil-drift">{site.name}</span>
      </h1>
      <p className="mt-8 max-w-2xl text-lg text-muted">{hero.subtitle}</p>
      <div className="mt-10 flex flex-wrap gap-3">
        <button className="sheen hairline rounded-full bg-surface px-6 py-3 text-sm font-medium">
          Let&apos;s talk ↗
        </button>
        <span className="font-mono text-sm text-gold">10:30 IST</span>
      </div>
      <ul className="mt-16 grid gap-4 md:grid-cols-4">
        {services.map((s) => (
          <li key={s} className="hairline rounded-card bg-surface p-6">
            {s}
          </li>
        ))}
      </ul>
    </main>
  );
}
