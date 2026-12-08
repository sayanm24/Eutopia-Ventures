import { visibilityDefaults } from "@/content/site";
import type { ItemKey, NavItem, PageKey, SectionKey, Work } from "@/content/site";

export type { NavItem } from "@/content/site";

/** Pure module (no server imports): safe for client components and tests. */
export interface Visibility {
  pages: Record<PageKey, boolean>;
  sections: Record<SectionKey, boolean>;
  works: Record<string, boolean>; // keyed by Work.id
  items: Record<ItemKey, boolean>;
}
export interface VisibilityRecord extends Visibility {
  updatedAt: string | null;
  updatedBy: string | null;
}

export function defaultVisibility(): Visibility {
  return structuredClone(visibilityDefaults) as Visibility;
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Fail-open merge: any bad or missing field falls back to its default. */
export function mergeVisibility(saved: unknown): Visibility {
  const out = defaultVisibility();
  if (!isObj(saved)) return out;
  for (const group of ["pages", "sections", "works", "items"] as const) {
    const src = saved[group];
    if (!isObj(src)) continue;
    const dst = out[group] as Record<string, boolean>;
    for (const k of Object.keys(dst)) if (typeof src[k] === "boolean") dst[k] = src[k] as boolean;
  }
  // Join moved from home to /studio: an older doc's "home.join" switch carries over unless "studio.join" is saved.
  const secs = saved.sections;
  if (isObj(secs) && typeof secs["home.join"] === "boolean" && typeof secs["studio.join"] !== "boolean") out.sections["studio.join"] = secs["home.join"];
  return out;
}

export function sanitizeVisibility(input: unknown): { value: Visibility; errors: Record<string, string> } {
  const value = defaultVisibility();
  const errors: Record<string, string> = {};
  if (!isObj(input)) return { value, errors: { visibility: "Must be an object." } };
  for (const group of ["pages", "sections", "works", "items"] as const) {
    const src = input[group];
    if (src === undefined) continue;
    if (!isObj(src)) {
      errors[group] = "Must be an object.";
      continue;
    }
    const dst = value[group] as Record<string, boolean>;
    for (const k of Object.keys(dst)) {
      if (!(k in src)) continue; // missing → default
      if (typeof src[k] === "boolean") dst[k] = src[k] as boolean;
      else errors[`${group}.${k}`] = "Must be on or off.";
    }
  }
  return { value, errors };
}

/** "show" = normal, "tagged" = admin preview of a hidden thing, null = do not render. */
export type Shown = "show" | "tagged" | null;
export function shown(on: boolean, preview: boolean): Shown {
  return on ? "show" : preview ? "tagged" : null;
}
export function pageShown(v: Visibility, page: PageKey, preview: boolean): Shown {
  return shown(v.pages[page] !== false, preview);
}
export function sectionShown(v: Visibility, key: SectionKey, preview: boolean): Shown {
  let on = v.sections[key] !== false;
  if (key === "home.experiencesSpotlight" && v.pages.experiences === false) on = false;
  if (key === "home.studioCard" && v.pages.studio === false) on = false;
  return shown(on, preview);
}
export function itemShown(v: Visibility, key: ItemKey, preview: boolean): Shown {
  return shown(v.items[key] !== false, preview);
}

export type ShownWork = Work & { hidden?: true };

const INTERNAL_PAGES: Record<string, PageKey> = { "/experiences": "experiences", "/studio": "studio" };

export function filterWorks(works: Work[], v: Visibility, preview: boolean): ShownWork[] {
  const out: ShownWork[] = [];
  for (const w of works) {
    const on = v.works[w.id] !== false;
    if (!on && !preview) continue;
    let url = w.url;
    if (url && url.startsWith("/")) {
      const page = INTERNAL_PAGES[url.split(/[?#]/)[0].replace(/\/$/, "")];
      if (page && v.pages[page] === false && !preview) url = null;
    }
    out.push({ ...w, url, ...(on ? {} : { hidden: true as const }) });
  }
  return out;
}

export function filterNav(items: readonly NavItem[], v: Visibility, preview: boolean): NavItem[] {
  const out: NavItem[] = [];
  for (const it of items) {
    const off = (it.page && pageShown(v, it.page, false) === null) || (it.section && sectionShown(v, it.section, false) === null);
    if (off && !preview) continue;
    const children = it.children && filterNav(it.children, v, preview);
    out.push({ ...it, ...(children && { children }), ...(off && { hidden: true as const }) });
  }
  return out;
}

export const PAGE_LABELS: Record<PageKey, string> = {
  experiences: "EUTOPIA Experiences page (/experiences)",
  studio: "Studio page (/studio)",
};
export const ITEM_LABELS: Record<ItemKey, string> = { statusBadge: "“Open for projects” badge" };
export const SECTION_LABELS: Record<SectionKey, string> = {
  "home.cardShowcase": "Business card",
  "home.experiencesSpotlight": "Experiences spotlight card",
  "home.studioCard": "Studio card",
  "home.works": "Works",
  "home.trailer": "Trailer",
  "home.whyUs": "About",
  "home.founders": "Founders",
  "home.faq": "FAQ",
  "home.askAi": "Ask AI",
  "home.contact": "Contact",
  "studio.services": "Services",
  "studio.process": "Process",
  "studio.join": "Join (form)",
  "studio.cta": "Call to action",
  "experiences.screenings": "Cinema Fan Expo",
  "experiences.meetups": "Meetups",
  "experiences.merch": "Merch",
  "experiences.cta": "Call to action",
};
