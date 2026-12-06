import { TopBar } from "@/components/layout/TopBar";
import { Hero } from "@/components/sections/Hero";
import { Services } from "@/components/sections/Services";
import { Works } from "@/components/sections/Works";
import { nav } from "@/content/site";

/** Sections that still render a placeholder; removed one by one as they are built. */
const built = new Set(["#home", "#works"]);

export default function Home() {
  return (
    <>
      <TopBar />
      <main>
        <Hero />
        <Services />
        <Works />
        {nav
          .filter((n) => !built.has(n.href))
          .map((n) => (
            <section
              key={n.href}
              id={n.href.slice(1)}
              className="flex min-h-[90vh] items-center justify-center border-b border-line"
            >
              <h2 className="px-6 font-display text-4xl text-muted md:text-6xl">{n.label}</h2>
            </section>
          ))}
      </main>
    </>
  );
}
