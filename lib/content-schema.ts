/**
 * Admin-editable site content. Defaults come from content/site.ts; the admin panel
 * saves overrides to Firestore (settings/content) and the public site merges them in.
 * Pure module (no server imports) so the admin editor and tests can use it too.
 */
import {
  announcement,
  cta,
  experiences,
  faq,
  founders,
  hero,
  join,
  nav,
  processTracks,
  sectionHeadings,
  services,
  site,
  studioCard,
  whyUs,
  works,
  type FaqItem,
  type Founder,
  type FounderId,
  type HeadingKey,
  type NavItem,
  type ProcessTrack,
  type SectionHeading,
  type Work,
  type WorkStatus,
} from "@/content/site";

export interface Social {
  label: string;
  href: string;
  /** How the founder card shows it: a QR code or the name as a text link. Unset = QR for LinkedIn/GitHub. */
  show?: "qr" | "word";
}

export interface EditableWork {
  name: string;
  oneLiner: string;
  tags: string[];
  status: WorkStatus;
  year: number | null;
  url: string | null;
}

export interface EditableFounder {
  role: string;
  bio: string | null;
  photo: string | null;
  socials: Social[];
}

export interface TitleBody {
  title: string;
  body: string;
}

export interface ExperiencesContent {
  eyebrow: string;
  headline: string;
  intro: string;
  screenings: TitleBody;
  meetups: TitleBody;
  merch: TitleBody;
  cta: { headline: string; body: string };
  spotlight: { eyebrow: string; headline: string; body: string; linkLabel: string };
}

export interface EditableStep {
  name: string;
  summary: string;
  points: string[];
}

/** Process plan text per track. Weeks, start and end stay in content/site.ts; steps are matched by position. */
export interface EditableTrack {
  label: string;
  steps: EditableStep[];
}

export interface JoinContent {
  eyebrow: string;
  headline: string;
  body: string;
}

export type AnnouncementMode = "off" | "popup" | "banner";
export const ANNOUNCEMENT_MODES: AnnouncementMode[] = ["off", "popup", "banner"];

/** Site-wide announcement: "popup" = gift pop-up, "banner" = heading strip at the top, "off" = nothing. */
export interface Announcement {
  mode: AnnouncementMode;
  headline: string;
  body: string;
  bookLabel: string;
  emailLabel: string;
  emailSubject: string;
}

export interface StudioCardContent {
  eyebrow: string;
  headline: string;
  body: string;
  linkLabel: string;
}

/** Stable key for a sidebar link, derived from its href: "/#join" -> "join", "/studio#process" -> "studio-process". */
export const navKey = (href: string) => href.replace(/^\//, "").replace(/[^a-z0-9]+/gi, "-").replace(/^-+|-+$/g, "") || "home";

function navLabels(items: readonly NavItem[], out: Record<string, string> = {}): Record<string, string> {
  for (const n of items) {
    out[navKey(n.href)] = n.label;
    if (n.children) navLabels(n.children, out);
  }
  return out;
}

/** Same menu with the edited labels; links, icons and visibility ties stay as in code. */
export function applyNavLabels(items: readonly NavItem[], labels: Record<string, string>): NavItem[] {
  return items.map((n) => ({
    ...n,
    label: labels[navKey(n.href)] || n.label,
    ...(n.children ? { children: applyNavLabels(n.children, labels) } : {}),
  }));
}

export interface EditableContent {
  announcement: Announcement;
  hero: { eyebrow: string; headline: string; subtitle: string };
  status: string;
  services: string[];
  works: Record<string, EditableWork>;
  founders: Record<FounderId, EditableFounder>;
  faq: { q: string; a: string }[];
  cta: { headline: string };
  experiences: ExperiencesContent;
  sections: Record<HeadingKey, SectionHeading>;
  whyUsItems: TitleBody[];
  process: Record<string, EditableTrack>;
  join: JoinContent;
  studioCard: StudioCardContent;
  nav: Record<string, string>;
}

/** What the public pages render. */
export interface SiteContent {
  announcement: Announcement;
  hero: EditableContent["hero"];
  status: string;
  services: string[];
  works: Work[];
  founders: Founder[];
  faq: FaqItem[];
  cta: { headline: string };
  experiences: EditableContent["experiences"];
  sections: EditableContent["sections"];
  whyUs: TitleBody[];
  process: ProcessTrack[];
  join: JoinContent;
  studioCard: StudioCardContent;
  nav: Record<string, string>;
}

export const LIMITS = { short: 120, medium: 300, long: 1200, list: 20 } as const;
const STATUSES: WorkStatus[] = ["live", "in-development", "planning"];

export function defaultEditable(): EditableContent {
  return {
    announcement: { ...announcement },
    hero: { eyebrow: hero.eyebrow, headline: hero.headline, subtitle: hero.subtitle },
    status: site.status,
    services: [...services],
    works: Object.fromEntries(works.map((w) => [w.id, { name: w.name, oneLiner: w.oneLiner, tags: [...w.tags], status: w.status, year: w.year, url: w.url }])),
    founders: Object.fromEntries(founders.map((f) => [f.id, { role: f.role, bio: f.bio, photo: f.photo, socials: f.socials.map((s) => ({ ...s })) }])) as Record<FounderId, EditableFounder>,
    faq: faq.map((f) => ({ q: f.q, a: f.a })),
    cta: { headline: cta.headline },
    experiences: structuredClone(experiences),
    sections: structuredClone(sectionHeadings) as Record<HeadingKey, SectionHeading>,
    whyUsItems: whyUs.map((w) => ({ title: w.title, body: w.body })),
    process: Object.fromEntries(
      processTracks.map((t) => [t.id, { label: t.label, steps: t.steps.map((st) => ({ name: st.name, summary: st.summary, points: [...st.points] })) }]),
    ),
    join: { eyebrow: join.eyebrow, headline: join.headline, body: join.body },
    studioCard: { eyebrow: studioCard.eyebrow, headline: studioCard.headline, body: studioCard.body, linkLabel: studioCard.linkLabel },
    nav: navLabels(nav),
  };
}

export const isTodoText = (s: string | null | undefined) => !s || !s.trim() || /^\s*TODO\b/i.test(s);

/** Overrides merged over the defaults. Unknown works/founders are ignored; missing ones keep defaults. */
export function applyEditable(e: EditableContent): SiteContent {
  return {
    announcement: { ...e.announcement },
    hero: { ...e.hero },
    status: e.status,
    services: e.services,
    works: works.map((w) => ({ ...w, ...(e.works[w.id] ?? {}) })),
    founders: founders.map((f) => ({ ...f, ...(e.founders[f.id] ?? {}) })),
    faq: e.faq.map((f) => ({ q: f.q, a: f.a, ...(isTodoText(f.a) ? { todo: true } : {}) })),
    cta: e.cta,
    experiences: e.experiences,
    sections: e.sections,
    whyUs: e.whyUsItems,
    process: processTracks.map((t) => {
      const o = e.process[t.id];
      return o ? { ...t, label: o.label, steps: t.steps.map((st, i) => ({ ...st, ...(o.steps[i] ?? {}) })) } : t;
    }),
    join: e.join,
    studioCard: e.studioCard,
    nav: e.nav,
  };
}

export const defaultSiteContent = (): SiteContent => applyEditable(defaultEditable());

// ---------- Validation ----------

type Errors = Record<string, string>;

const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

function text(v: unknown, path: string, max: number, errors: Errors, { required = true } = {}): string {
  const s = typeof v === "string" ? v.trim() : "";
  if (required && !s) errors[path] = "Required.";
  else if (s.length > max) errors[path] = `Keep it under ${max} characters.`;
  return s.slice(0, max);
}

const isHttps = (s: string) => {
  try {
    return new URL(s).protocol === "https:";
  } catch {
    return false;
  }
};

/** Site-internal path such as "/experiences". */
export const isInternalPath = (s: string) => /^\/[a-z0-9\-/]*$/.test(s) && !s.startsWith("//");

function url(v: unknown, path: string, errors: Errors, { internal = false } = {}): string | null {
  const s = typeof v === "string" ? v.trim() : "";
  if (!s) return null;
  const ok = isHttps(s) || (internal && isInternalPath(s));
  if (!ok || s.length > 500) errors[path] = internal ? "Use a full https:// link or a site path like /experiences." : "Use a full https:// link.";
  return s;
}

function experiencesBlock(v: unknown, errors: Errors): ExperiencesContent {
  const e = obj(v);
  const p = "experiences";
  const tb = (k: "screenings" | "meetups" | "merch"): TitleBody => {
    const o = obj(e[k]);
    return { title: text(o.title, `${p}.${k}.title`, LIMITS.short, errors), body: text(o.body, `${p}.${k}.body`, LIMITS.medium, errors) };
  };
  const c = obj(e.cta);
  const s = obj(e.spotlight);
  return {
    eyebrow: text(e.eyebrow, `${p}.eyebrow`, LIMITS.short, errors),
    headline: text(e.headline, `${p}.headline`, LIMITS.short, errors),
    intro: text(e.intro, `${p}.intro`, LIMITS.medium, errors),
    screenings: tb("screenings"),
    meetups: tb("meetups"),
    merch: tb("merch"),
    cta: { headline: text(c.headline, `${p}.cta.headline`, LIMITS.short, errors), body: text(c.body, `${p}.cta.body`, LIMITS.medium, errors) },
    spotlight: {
      eyebrow: text(s.eyebrow, `${p}.spotlight.eyebrow`, LIMITS.short, errors),
      headline: text(s.headline, `${p}.spotlight.headline`, LIMITS.short, errors),
      body: text(s.body, `${p}.spotlight.body`, LIMITS.medium, errors),
      linkLabel: text(s.linkLabel, `${p}.spotlight.linkLabel`, LIMITS.short, errors),
    },
  };
}

function heading(v: unknown, path: string, errors: Errors): SectionHeading {
  const o = obj(v);
  const opt = { required: false };
  return {
    eyebrow: text(o.eyebrow, `${path}.eyebrow`, LIMITS.short, errors),
    headline: text(o.headline, `${path}.headline`, LIMITS.short, errors, opt),
    accent: text(o.accent, `${path}.accent`, LIMITS.short, errors, opt),
    body: text(o.body, `${path}.body`, LIMITS.medium, errors, opt),
  };
}

function list<T>(v: unknown, path: string, errors: Errors, each: (item: unknown, i: number) => T | null): T[] {
  const arr = Array.isArray(v) ? v : [];
  if (arr.length > LIMITS.list) errors[path] = `At most ${LIMITS.list} items.`;
  return arr
    .slice(0, LIMITS.list)
    .map(each)
    .filter((x): x is T => x !== null);
}

function socials(v: unknown, path: string, errors: Errors): Social[] {
  return list(v, path, errors, (item, i) => {
    const o = obj(item);
    const label = typeof o.label === "string" ? o.label.trim() : "";
    const href = typeof o.href === "string" ? o.href.trim() : "";
    if (!label && !href) return null; // empty row
    const out: Social = { label: text(label, `${path}.${i}.label`, 40, errors), href: url(href, `${path}.${i}.href`, errors) ?? "" };
    if (o.show === "qr" || o.show === "word") out.show = o.show;
    if (!href) errors[`${path}.${i}.href`] = "Required.";
    return out;
  });
}

/** Cleans untrusted input from the admin editor. Returns field errors keyed by path (e.g. "works.skyhaze.url"). */
export function sanitizeEditable(input: unknown): { value: EditableContent; errors: Errors } {
  const errors: Errors = {};
  const i = obj(input);
  const d = defaultEditable();

  const h = obj(i.hero);
  const value: EditableContent = {
    announcement: (() => {
      const o = obj(i.announcement);
      const mode = ANNOUNCEMENT_MODES.includes(o.mode as AnnouncementMode) ? (o.mode as AnnouncementMode) : d.announcement.mode;
      if (o.mode !== undefined && o.mode !== mode) errors["announcement.mode"] = "Choose Off, Pop-up or Heading.";
      return {
        mode,
        headline: text(o.headline, "announcement.headline", LIMITS.short, errors),
        body: text(o.body, "announcement.body", LIMITS.medium, errors),
        bookLabel: text(o.bookLabel, "announcement.bookLabel", 30, errors),
        emailLabel: text(o.emailLabel, "announcement.emailLabel", 30, errors),
        emailSubject: text(o.emailSubject, "announcement.emailSubject", LIMITS.short, errors),
      };
    })(),
    hero: {
      eyebrow: text(h.eyebrow, "hero.eyebrow", LIMITS.short, errors),
      headline: text(h.headline, "hero.headline", LIMITS.short, errors),
      subtitle: text(h.subtitle, "hero.subtitle", LIMITS.medium, errors),
    },
    status: text(i.status, "status", 40, errors),
    services: list(i.services, "services", errors, (s, n) => (typeof s === "string" && s.trim() ? text(s, `services.${n}`, 60, errors) : null)),
    works: {},
    founders: {} as Record<FounderId, EditableFounder>,
    faq: list(i.faq, "faq", errors, (item, n) => {
      const o = obj(item);
      if (!(typeof o.q === "string" && o.q.trim()) && !(typeof o.a === "string" && o.a.trim())) return null; // empty row
      return { q: text(o.q, `faq.${n}.q`, LIMITS.medium, errors), a: text(o.a, `faq.${n}.a`, LIMITS.long, errors, { required: false }) };
    }),
    cta: { headline: text(obj(i.cta).headline, "cta.headline", LIMITS.short, errors) },
    experiences: experiencesBlock(i.experiences, errors),
    sections: Object.fromEntries((Object.keys(d.sections) as HeadingKey[]).map((k) => [k, heading(obj(i.sections)[k], `sections.${k}`, errors)])) as Record<HeadingKey, SectionHeading>,
    whyUsItems: list(i.whyUsItems, "whyUsItems", errors, (item, n) => {
      const o = obj(item);
      if (!(typeof o.title === "string" && o.title.trim()) && !(typeof o.body === "string" && o.body.trim())) return null; // empty row
      return { title: text(o.title, `whyUsItems.${n}.title`, LIMITS.short, errors), body: text(o.body, `whyUsItems.${n}.body`, LIMITS.medium, errors) };
    }),
    process: {},
    join: (() => {
      const o = obj(i.join);
      return {
        eyebrow: text(o.eyebrow, "join.eyebrow", LIMITS.short, errors),
        headline: text(o.headline, "join.headline", LIMITS.short, errors),
        body: text(o.body, "join.body", LIMITS.medium, errors),
      };
    })(),
    studioCard: (() => {
      const o = obj(i.studioCard);
      return {
        eyebrow: text(o.eyebrow, "studioCard.eyebrow", LIMITS.short, errors),
        headline: text(o.headline, "studioCard.headline", LIMITS.short, errors),
        body: text(o.body, "studioCard.body", LIMITS.medium, errors),
        linkLabel: text(o.linkLabel, "studioCard.linkLabel", LIMITS.short, errors),
      };
    })(),
    nav: Object.fromEntries(Object.keys(d.nav).map((k) => [k, text(obj(i.nav)[k], `nav.${k}`, 30, errors)])),
  };
  if (!value.whyUsItems.length) errors.whyUsItems = "Add at least one item.";
  for (const [id, dt] of Object.entries(d.process)) {
    const t = obj(obj(i.process)[id]);
    const steps = Array.isArray(t.steps) ? t.steps : [];
    const p = `process.${id}`;
    value.process[id] = {
      label: text(t.label, `${p}.label`, 40, errors),
      steps: dt.steps.map((_, n) => {
        const st = obj(steps[n]);
        const sp = `${p}.steps.${n}`;
        return {
          name: text(st.name, `${sp}.name`, 60, errors),
          summary: text(st.summary, `${sp}.summary`, LIMITS.medium, errors),
          points: list(st.points, `${sp}.points`, errors, (pt, k) => (typeof pt === "string" && pt.trim() ? text(pt, `${sp}.points.${k}`, 150, errors) : null)),
        };
      }),
    };
  }
  if (!value.services.length) errors.services = "Add at least one service.";

  const iw = obj(i.works);
  for (const id of Object.keys(d.works)) {
    const w = obj(iw[id]);
    const p = `works.${id}`;
    const yearRaw = typeof w.year === "number" ? w.year : typeof w.year === "string" && w.year.trim() ? Number(w.year) : null;
    if (yearRaw !== null && !(Number.isInteger(yearRaw) && yearRaw >= 2000 && yearRaw <= 2100)) errors[`${p}.year`] = "Use a year like 2026.";
    const status = STATUSES.includes(w.status as WorkStatus) ? (w.status as WorkStatus) : d.works[id].status;
    value.works[id] = {
      name: text(w.name, `${p}.name`, 60, errors),
      oneLiner: text(w.oneLiner, `${p}.oneLiner`, LIMITS.medium, errors, { required: false }),
      tags: list(w.tags, `${p}.tags`, errors, (t) => (typeof t === "string" && t.trim() ? t.trim().slice(0, 30) : null)),
      status,
      year: errors[`${p}.year`] ? null : yearRaw,
      url: url(w.url, `${p}.url`, errors, { internal: true }),
    };
  }

  const ifo = obj(i.founders);
  for (const id of Object.keys(d.founders) as FounderId[]) {
    const f = obj(ifo[id]);
    const p = `founders.${id}`;
    const role = text(f.role, `${p}.role`, 60, errors);
    const bio = text(f.bio, `${p}.bio`, LIMITS.long, errors, { required: false });
    const photo = typeof f.photo === "string" ? f.photo.trim() : "";
    if (photo && !(/^\/[\w\-./]+\.(jpe?g|png|webp|avif)$/i.test(photo) && !photo.includes("..")) && !isHttps(photo)) {
      errors[`${p}.photo`] = "Use a path like /founders/sayan.jpg or an https:// image link.";
    }
    value.founders[id] = { role, bio: bio || null, photo: photo || null, socials: socials(f.socials, `${p}.socials`, errors) };
  }

  return { value, errors };
}

/** Saved (possibly partial or older) overrides merged over today's defaults, for reading back from the store. */
export function mergeSaved(saved: unknown): EditableContent {
  const d = defaultEditable();
  const s = obj(saved);
  const pick = <K extends keyof EditableContent>(k: K) => (s[k] === undefined ? d[k] : s[k]);
  const sNav = obj(s.nav);
  // Join moved from "/#join" to "/studio#join": carry an older saved label over to the new key.
  const navSaved = typeof sNav.join === "string" && sNav["studio-join"] === undefined ? { ...sNav, "studio-join": sNav.join } : sNav;
  const candidate = {
    announcement: { ...d.announcement, ...obj(s.announcement) },
    hero: { ...d.hero, ...obj(s.hero) },
    status: pick("status"),
    services: pick("services"),
    works: Object.fromEntries(Object.keys(d.works).map((id) => [id, { ...d.works[id], ...obj(obj(s.works)[id]) }])),
    founders: Object.fromEntries(Object.keys(d.founders).map((id) => [id, { ...d.founders[id as FounderId], ...obj(obj(s.founders)[id]) }])),
    faq: pick("faq"),
    cta: { ...d.cta, ...obj(s.cta) },
    experiences: (() => {
      const de = d.experiences;
      const se = obj(s.experiences);
      return {
        ...de,
        ...se,
        screenings: { ...de.screenings, ...obj(se.screenings) },
        meetups: { ...de.meetups, ...obj(se.meetups) },
        merch: { ...de.merch, ...obj(se.merch) },
        cta: { ...de.cta, ...obj(se.cta) },
        spotlight: { ...de.spotlight, ...obj(se.spotlight) },
      };
    })(),
    sections: Object.fromEntries(Object.keys(d.sections).map((k) => [k, { ...d.sections[k as HeadingKey], ...obj(obj(s.sections)[k]) }])),
    whyUsItems: pick("whyUsItems"),
    process: Object.fromEntries(
      Object.entries(d.process).map(([id, dt]) => {
        const st = obj(obj(s.process)[id]);
        const steps = Array.isArray(st.steps) ? st.steps : [];
        return [id, { ...dt, ...st, steps: dt.steps.map((ds, n) => ({ ...ds, ...obj(steps[n]) })) }];
      }),
    ),
    join: { ...d.join, ...obj(s.join) },
    studioCard: { ...d.studioCard, ...obj(s.studioCard) },
    nav: { ...d.nav, ...navSaved },
  };
  // Whatever was saved passed validation then; re-sanitize anyway and fall back per field on errors.
  const { value, errors } = sanitizeEditable(candidate);
  if (Object.keys(errors).length) console.warn("[content] saved content has invalid fields, using what is valid:", Object.keys(errors).join(", "));
  return value;
}
