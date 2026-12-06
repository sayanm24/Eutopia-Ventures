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

export default function Home() {
  return (
    <>
      <TopBar />
      <main>
        <Hero />
        <Services />
        <Works />
        <Trailer />
        <WhyUs />
        <Founders />
        <Process />
        <Faq />
        <AskAi />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
