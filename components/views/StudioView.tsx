import { Announcement } from "@/components/announce/Announcement";
import { Screen } from "@/components/layout/Screen";
import { Sidebar } from "@/components/layout/Sidebar";
import { Contact, Footer } from "@/components/sections/Contact";
import { Join } from "@/components/sections/Join";
import { Process } from "@/components/sections/Process";
import { Services } from "@/components/sections/Services";
import { Gate, HiddenPageNotice, statusFor } from "@/components/views/gate";
import { nav as siteNav, site } from "@/content/site";
import { applyNavLabels } from "@/lib/content-schema";
import { getSiteContent } from "@/lib/content";
import { getVisibility } from "@/lib/visibility";
import { filterNav, itemShown, pageShown, sectionShown } from "@/lib/visibility-schema";

/** /studio: the product studio (services, process, call to action). */
export async function StudioView({ preview }: { preview: boolean }) {
  const [c, v] = await Promise.all([getSiteContent(), getVisibility()]);
  const nav = filterNav(applyNavLabels(siteNav, c.nav), v, preview);
  const status = statusFor(itemShown(v, "statusBadge", preview), c.status);
  const studioCard = c.studioCard;
  const s = (key: Parameters<typeof sectionShown>[1]) => sectionShown(v, key, preview);

  return (
    <>
      {/* Gift pop-up only (not the banner): closing it once hides it on every page for the visit. */}
      {c.announcement.mode === "popup" && <Announcement a={c.announcement} email={site.email} />}
      <Sidebar nav={nav} status={status} />
      <HiddenPageNotice shown={pageShown(v, "studio", preview)} />
      <Screen>
        <main>
          <section id="home" aria-labelledby="studio-title" className="relative overflow-x-clip px-4 pt-16 pb-16 sm:px-6 sm:pt-20 sm:pb-20 lg:pt-28">
            {/* Soft glow that fades out on its own: no hard edge where the section ends */}
            <div aria-hidden className="pointer-events-none absolute -top-40 left-1/2 size-[50rem] max-w-[200vw] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(212_175_55/0.09),transparent)]" />
            <div className="relative mx-auto max-w-[1240px]">
              <p className="eyebrow">
                <span className="text-gold">✦</span> {studioCard.eyebrow}
              </p>
              <h1
                id="studio-title"
                className="mt-6 max-w-[18ch] font-display text-[clamp(2.6rem,7vw,6.2rem)] font-medium leading-[0.95] tracking-[-0.03em] text-cream"
              >
                {studioCard.headline}
              </h1>
              <p className="mt-8 max-w-2xl text-lg leading-relaxed text-muted">{studioCard.body}</p>
            </div>
          </section>
          <Gate shown={s("studio.services")}>
            <Services services={c.services} heading={c.sections.services} />
          </Gate>
          <Gate shown={s("studio.process")}>
            <Process heading={c.sections.process} processTracks={c.process} />
          </Gate>
          <Gate shown={s("studio.join")}>
            <Join join={c.join} />
          </Gate>
          <Gate shown={s("studio.cta")}>
            <Contact cta={c.cta} status={status} />
          </Gate>
        </main>
        <Footer founders={c.founders} nav={nav} />
      </Screen>
    </>
  );
}
