import { Announcement } from "@/components/announce/Announcement";
import { Intro } from "@/components/intro/Intro";
import { Screen } from "@/components/layout/Screen";
import { Sidebar } from "@/components/layout/Sidebar";
import { AskAi } from "@/components/sections/AskAi";
import { Contact, Footer } from "@/components/sections/Contact";
import { ExperiencesSpotlight } from "@/components/sections/ExperiencesSpotlight";
import { Faq } from "@/components/sections/Faq";
import { Founders } from "@/components/sections/Founders";
import { Hero } from "@/components/sections/Hero";
import { StudioCard } from "@/components/sections/StudioCard";
import { Trailer } from "@/components/sections/Trailer";
import { WhyUs } from "@/components/sections/WhyUs";
import { Works } from "@/components/sections/Works";
import { Gate, statusFor } from "@/components/views/gate";
import { BusinessCard } from "@/components/ui/BusinessCard";
import { nav as siteNav, site } from "@/content/site";
import { applyNavLabels } from "@/lib/content-schema";
import { getSiteContent } from "@/lib/content";
import { getVisibility } from "@/lib/visibility";
import { filterNav, filterWorks, itemShown, sectionShown } from "@/lib/visibility-schema";

/** Home page ("/"). Visitors get the cached version; admins get it via /preview with hidden parts tagged. */
export async function HomeView({ preview }: { preview: boolean }) {
  const [c, v] = await Promise.all([getSiteContent(), getVisibility()]);
  const works = filterWorks(c.works, v, preview);
  const nav = filterNav(applyNavLabels(siteNav, c.nav), v, preview);
  const status = statusFor(itemShown(v, "statusBadge", preview), c.status);
  const s = (key: Parameters<typeof sectionShown>[1]) => sectionShown(v, key, preview);

  const cardShown = s("home.cardShowcase");
  const card = cardShown ? (
    <Gate shown={cardShown}>
      <BusinessCard founders={c.founders} />
    </Gate>
  ) : undefined;

  return (
    <>
      <Intro founders={c.founders} email={site.email} />
      <Announcement a={c.announcement} email={site.email} />
      <Sidebar nav={nav} status={status} />
      <Screen>
        <main>
          <Hero hero={c.hero} works={works} card={card} />
          <Gate shown={s("home.experiencesSpotlight")}>
            <ExperiencesSpotlight spotlight={c.experiences.spotlight} />
          </Gate>
          <Gate shown={s("home.studioCard")}>
            <StudioCard studioCard={c.studioCard} />
          </Gate>
          {works.length > 0 && (
            <Gate shown={s("home.works")}>
              <Works works={works} heading={c.sections.works} />
            </Gate>
          )}
          <Gate shown={s("home.trailer")}>
            <Trailer heading={c.sections.trailer} />
          </Gate>
          <Gate shown={s("home.whyUs")}>
            <WhyUs heading={c.sections.whyUs} items={c.whyUs} />
          </Gate>
          <Gate shown={s("home.founders")}>
            <Founders founders={c.founders} heading={c.sections.founders} />
          </Gate>
          <Gate shown={s("home.faq")}>
            <Faq faq={c.faq} heading={c.sections.faq} />
          </Gate>
          <Gate shown={s("home.askAi")}>
            <AskAi />
          </Gate>
          <Gate shown={s("home.contact")}>
            <Contact cta={c.cta} status={status} />
          </Gate>
        </main>
        <Footer founders={c.founders} nav={nav} />
      </Screen>
    </>
  );
}
