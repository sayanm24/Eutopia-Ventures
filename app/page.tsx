import { TopBar } from "@/components/layout/TopBar";
import { hero, nav } from "@/content/site";

export default function Home() {
  return (
    <>
      <TopBar />
      <main>
        {nav.map((n, i) => (
          <section
            key={n.href}
            id={n.href.slice(1)}
            className="flex min-h-[90vh] items-center justify-center border-b border-line"
          >
            <h2 className="px-6 font-display text-4xl text-muted md:text-6xl">
              {i === 0 ? hero.headline : n.label}
            </h2>
          </section>
        ))}
      </main>
    </>
  );
}
