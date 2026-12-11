import { Announcement } from "@/components/announce/Announcement";
import { Screen } from "@/components/layout/Screen";
import { Sidebar } from "@/components/layout/Sidebar";
import { Footer } from "@/components/sections/Contact";
import { ExperienceBlock, ExperiencesCta, ExperiencesIntro, ExperiencesShowcase } from "@/components/sections/Experiences";
import { Gate, HiddenPageNotice, statusFor } from "@/components/views/gate";
import { nav as siteNav, site } from "@/content/site";
import { applyNavLabels } from "@/lib/content-schema";
import { getSiteContent } from "@/lib/content";
import { getVisibility } from "@/lib/visibility";
import { filterNav, itemShown, pageShown, sectionShown } from "@/lib/visibility-schema";

const BLOCKS = ["screenings", "merch", "meetups"] as const;

/** /experiences: EUTOPIA Experiences (screenings, meetups, merch drops). All text is admin-editable. */
export async function ExperiencesView({ preview }: { preview: boolean }) {
  const [c, v] = await Promise.all([getSiteContent(), getVisibility()]);
  const e = c.experiences;
  const nav = filterNav(applyNavLabels(siteNav, c.nav), v, preview);
  const status = statusFor(itemShown(v, "statusBadge", preview), c.status);

  return (
    <>
      {/* Gift pop-up only (not the banner): closing it once hides it on every page for the visit. */}
      {c.announcement.mode === "popup" && <Announcement a={c.announcement} email={site.email} />}
      <Sidebar nav={nav} status={status} />
      <HiddenPageNotice shown={pageShown(v, "experiences", preview)} />
      <Screen>
        <main>
          <ExperiencesIntro content={e} />
          {BLOCKS.map((id, i) => (
            <Gate key={id} shown={sectionShown(v, `experiences.${id}`, preview)}>
              <ExperienceBlock id={id} index={i + 1} block={e[id]} />
            </Gate>
          ))}
          <ExperiencesShowcase />
          <Gate shown={sectionShown(v, "experiences.cta", preview)}>
            <ExperiencesCta cta={e.cta} />
          </Gate>
        </main>
        <Footer founders={c.founders} nav={nav} />
      </Screen>
    </>
  );
}
