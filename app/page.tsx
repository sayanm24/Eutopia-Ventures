import { TopBar } from "@/components/layout/TopBar";
import { AskAi } from "@/components/sections/AskAi";
import { Contact, Footer } from "@/components/sections/Contact";
import { Faq } from "@/components/sections/Faq";
import { Founders } from "@/components/sections/Founders";
import { Hero } from "@/components/sections/Hero";
import { Process } from "@/components/sections/Process";
import { Services } from "@/components/sections/Services";
import { Trailer } from "@/components/sections/Trailer";
import { WhyUs } from "@/components/sections/WhyUs";
import { Works } from "@/components/sections/Works";
import { getSiteContent } from "@/lib/content";

export default async function Home() {
  // Defaults from content/site.ts plus edits saved in /admin → Content (cached).
  const c = await getSiteContent();
  return (
    <>
      <TopBar status={c.status} />
      <main>
        <Hero hero={c.hero} works={c.works} />
        <Services services={c.services} />
        <Works works={c.works} />
        <Trailer />
        <WhyUs />
        <Founders founders={c.founders} />
        <Process />
        <Faq faq={c.faq} />
        <AskAi />
        <Contact cta={c.cta} status={c.status} />
      </main>
      <Footer founders={c.founders} />
    </>
  );
}
