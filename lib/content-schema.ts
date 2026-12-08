/**
 * Admin-editable site content. Defaults come from content/site.ts; the admin panel
 * saves overrides to Firestore (settings/content) and the public site merges them in.
 * Pure module (no server imports) so the admin editor and tests can use it too.
 */
import { cta, experiences, faq, founders, hero, services, site, works, type FaqItem, type Founder, type FounderId, type Work, type WorkStatus } from "@/content/site";

export interface Social {
  label: string;
  href: string;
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

export interface EditableContent {
  hero: { eyebrow: string; headline: string; subtitle: string };
  status: string;
  services: string[];
  works: Record<string, EditableWork>;
  founders: Record<FounderId, EditableFounder>;
  faq: { q: string; a: string }[];
  cta: { headline: string };
  experiences: ExperiencesContent;
}

/** What the public pages render. */
export interface SiteContent {
  hero: EditableContent["hero"];
  status: string;
  services: string[];
  works: Work[];
  founders: Founder[];
  faq: FaqItem[];
  cta: { headline: string };
  experiences: EditableContent["experiences"];
}

export const LIMITS = { short: 120, medium: 300, long: 1200, list: 20 } as const;
const STATUSES: WorkStatus[] = ["live", "in-development", "planning"];

export function defaultEditable(): EditableContent {
  return {
    hero: { eyebrow: hero.eyebrow, headline: hero.headline, subtitle: hero.subtitle },
    status: site.status,
    services: [...services],
    works: Object.fromEntries(works.map((w) => [w.id, { name: w.name, oneLiner: w.oneLiner, tags: [...w.tags], status: w.status, year: w.year, url: w.url }])),
    founders: Object.fromEntries(founders.map((f) => [f.id, { bio: f.bio, photo: f.photo, socials: f.socials.map((s) => ({ ...s })) }])) as Record<FounderId, EditableFounder>,
    faq: faq.map((f) => ({ q: f.q, a: f.a })),
    cta: { headline: cta.headline },
    experiences: structuredClone(experiences),
  };
}

export const isTodoText = (s: string | null | undefined) => !s || !s.trim() || /^\s*TODO\b/i.test(s);

/** Overrides merged over the defaults. Unknown works/founders are ignored; missing ones keep defaults. */
export function applyEditable(e: EditableContent): SiteContent {
  return {
    hero: { ...e.hero },
    status: e.status,
    services: e.services,
    works: works.map((w) => ({ ...w, ...(e.works[w.id] ?? {}) })),
    founders: founders.map((f) => ({ ...f, ...(e.founders[f.id] ?? {}) })),
    faq: e.faq.map((f) => ({ q: f.q, a: f.a, ...(isTodoText(f.a) ? { todo: true } : {}) })),
    cta: e.cta,
    experiences: e.experiences,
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
    const out = { label: text(label, `${path}.${i}.label`, 40, errors), href: url(href, `${path}.${i}.href`, errors) ?? "" };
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
  };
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
    const bio = text(f.bio, `${p}.bio`, LIMITS.long, errors, { required: false });
    const photo = typeof f.photo === "string" ? f.photo.trim() : "";
    if (photo && !(/^\/[\w\-./]+\.(jpe?g|png|webp|avif)$/i.test(photo) && !photo.includes("..")) && !isHttps(photo)) {
      errors[`${p}.photo`] = "Use a path like /founders/sayan.jpg or an https:// image link.";
    }
    value.founders[id] = { bio: bio || null, photo: photo || null, socials: socials(f.socials, `${p}.socials`, errors) };
  }

  return { value, errors };
}

/** Saved (possibly partial or older) overrides merged over today's defaults, for reading back from the store. */
export function mergeSaved(saved: unknown): EditableContent {
  const d = defaultEditable();
  const s = obj(saved);
  const pick = <K extends keyof EditableContent>(k: K) => (s[k] === undefined ? d[k] : s[k]);
  const candidate = {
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
  };
  // Whatever was saved passed validation then; re-sanitize anyway and fall back per field on errors.
  const { value, errors } = sanitizeEditable(candidate);
  if (Object.keys(errors).length) console.warn("[content] saved content has invalid fields, using what is valid:", Object.keys(errors).join(", "));
  return value;
}
