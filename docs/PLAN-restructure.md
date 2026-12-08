# PLAN — Restructure (/, /studio, /experiences) + visibility switches + polish

Status: planned 2026-12-08, not built. Scope A–E as approved by the user (see the lead's brief).
Out of scope: hero video, business-card QR, domain, founder bios.

Rule: ONE owner per file. If a piece needs a change in a file it does not own, it codes against the
contract below and lists the request in its report. Contracts in section 3 are binding.

---

## 1. Pieces (wave 1, all three in parallel)

### P1 — Visibility core + admin tab + proxy (owner: lf-backend)
Owns (create or edit):
- `lib/visibility-schema.ts` (NEW, pure: no server imports; types, merge, sanitize, filter helpers, labels)
- `lib/visibility.ts` (NEW, server-only: cached public read, uncached admin read, save)
- `lib/preview.ts` (NEW, server-only: `requirePreviewAdmin()`)
- `app/api/admin/visibility/route.ts` (NEW: GET / PUT)
- `app/admin/(panel)/visibility/page.tsx` (NEW: the switches UI)
- `components/admin/AdminShell.tsx` (add tab `{ href: "/admin/visibility", label: "Visibility" }`)
- `proxy.ts` (admin rewrite to /preview, /preview guard; keep maintenance gate + admin guard)
- `app/robots.ts` (disallow `/preview`)
- `tests/visibility.test.ts` (NEW)
Delivers: everything in contracts 3.1, 3.2, 3.5, 3.6. Imports `visibilityDefaults`, `navByPage`
from `content/site.ts` (written by P2 to the exact shape in 3.1/3.4); until P2 lands, a local
copy in the test is fine, but the shipped code must import from `content/site.ts`.

### P2 — Content, routes, page views (owner: lf-frontend-a)
Owns:
- `content/site.ts` (hero copy, works rename + Chat line removal, `visibilityDefaults`, `navByPage`,
  experiences defaults, studio-card text, branding track rows, site.description)
- `lib/content-schema.ts`, `app/admin/(panel)/content/page.tsx`, `tests/content.test.ts`
- `app/page.tsx` (thin: renders `<HomeView preview={false} />`)
- `app/studio/page.tsx`, `app/experiences/page.tsx` (NEW, thin, + `metadata`)
- `app/preview/layout.tsx` (NEW: `robots: { index: false }`), `app/preview/page.tsx`,
  `app/preview/studio/page.tsx`, `app/preview/experiences/page.tsx` (NEW: `requirePreviewAdmin()` then the view with `preview`)
- `components/views/HomeView.tsx`, `components/views/StudioView.tsx`, `components/views/ExperiencesView.tsx` (NEW)
- `components/sections/ExperiencesSpotlight.tsx`, `components/sections/StudioCard.tsx`,
  `components/sections/Experiences.tsx` (NEW; Experiences = intro + screenings/meetups/merch blocks + CTA)
- `app/sitemap.ts` (add /studio, /experiences; omit hidden pages via `getVisibility()`), `app/layout.tsx` (metadata title/description only)
Delivers: contracts 3.3, 3.4, 3.7; views apply the P1 helpers (3.2) and wrap hidden-but-previewed
sections in P3's `<HiddenTag>` (3.6).

### P3 — Section UI, nav, mobile polish, Ask AI logos (owner: lf-frontend-b)
Owns:
- `components/layout/TopBar.tsx` (prop-driven nav, cross-page links, optional status badge)
- `components/sections/{Hero,Works,Services,WhyUs,Process,Founders,Faq,Trailer,AskAi,Contact}.tsx`
- `components/hero/StudioScene.tsx` (timeline respects hidden works)
- `components/ui/HiddenTag.tsx` (NEW), `components/ui/BrandIcons.tsx` (NEW: LinkedIn/GitHub/Instagram + AI marks)
- `app/globals.css` (scroll-margin-top, `.hidden-tag` dashed gold style if not pure Tailwind)
Delivers: contracts 3.6, 3.8; D and E of the scope. Does NOT edit `content/site.ts` (branding
rows are P2's, P3 only renders `processTracks`).

### Wave 2 (sequential, after P1–P3 merge) — Integration & QA (owner: lf-tester)
- `npm test`, `npm run build` (watch cacheComponents/prerender errors, notFound on hidden pages).
- Manual matrix: visitor vs admin × {/, /studio, /experiences, /preview/*} × maintenance on/off; toggle
  each switch and confirm the cached page updates after PUT (revalidateTag).
- Mobile screenshots at 375 px: header offset on #anchors, card stack, Gantt sticky labels, founder icons.
- Log fixes in `BUG_LOG.md`; update `PROJECT_BRIEF.md` Status/Key files (lead or tester, single owner).

---

## 2. Order of work inside wave 1
P2 writes `visibilityDefaults` + `navByPage` into `content/site.ts` FIRST (exact literals from 3.1/3.4)
so P1 and P3 compile against the real file early. Everything else is parallel.

---

## 3. Contracts

### 3.1 Keys and defaults (`content/site.ts`, owned by P2, consumed by P1)
```ts
export type PageKey = "experiences" | "studio";             // "/" (home) can never be hidden
export type ItemKey = "statusBadge";                         // the "Open for projects" badge everywhere
export const sectionKeys = {
  home: ["experiencesSpotlight", "studioCard", "works", "trailer", "founders", "askAi", "contact"],
  studio: ["services", "whyUs", "process", "faq", "cta"],
  experiences: ["screenings", "meetups", "merch", "cta"],
} as const;
export type SectionPage = keyof typeof sectionKeys;          // "home" | "studio" | "experiences"
export type SectionKey = { [P in SectionPage]: `${P}.${(typeof sectionKeys)[P][number]}` }[SectionPage];
// e.g. "home.works", "studio.process", "experiences.merch"

export const visibilityDefaults = {
  pages: { experiences: true, studio: true },
  sections: Object.fromEntries(
    Object.entries(sectionKeys).flatMap(([p, ks]) => ks.map((k) => [`${p}.${k}`, true])),
  ) as Record<SectionKey, boolean>,
  works: { skyhaze: true, "fandom-fest": true, "eutopia-chat": false, "portfolio-maker": false } as Record<string, boolean>,
  items: { statusBadge: true },
};
```
Hero, TopBar and Footer are not switchable. Work ids stay as they are (`fandom-fest` keeps its id
so saved content overrides and visibility entries keep matching).

### 3.2 Pure module `lib/visibility-schema.ts` (P1)
```ts
export interface Visibility {
  pages: Record<PageKey, boolean>;
  sections: Record<SectionKey, boolean>;
  works: Record<string, boolean>;   // keyed by Work.id; unknown ids dropped, missing ids → default
  items: Record<ItemKey, boolean>;
}
export interface VisibilityRecord extends Visibility { updatedAt: string | null; updatedBy: string | null }

export function defaultVisibility(): Visibility;                       // deep copy of visibilityDefaults
export function mergeVisibility(saved: unknown): Visibility;           // fail-open: any bad/missing field → default
export function sanitizeVisibility(input: unknown): { value: Visibility; errors: Record<string, string> };
//   errors keyed by path ("sections.home.works"): non-boolean → "Must be on or off."; unknown keys ignored.

/** Render decision for one thing. "show" = normal, "tagged" = admin preview of a hidden thing, null = do not render. */
export type Shown = "show" | "tagged" | null;
export function shown(on: boolean, preview: boolean): Shown;           // on→"show"; !on&&preview→"tagged"; else null
export function pageShown(v: Visibility, page: PageKey, preview: boolean): Shown;
export function sectionShown(v: Visibility, key: SectionKey, preview: boolean): Shown;
//   effective rule: home.experiencesSpotlight also needs pages.experiences; home.studioCard needs pages.studio.
export function itemShown(v: Visibility, key: ItemKey, preview: boolean): Shown;
export type ShownWork = Work & { hidden?: true };
export function filterWorks(works: Work[], v: Visibility, preview: boolean): ShownWork[];
//   visitors: hidden works removed; preview: kept with hidden:true. A work whose url is an internal
//   path to a hidden page gets url:null for visitors.
export type NavItem = { label: string; href: string; section?: SectionKey; page?: PageKey; hidden?: true };
export function filterNav(items: readonly NavItem[], v: Visibility, preview: boolean): NavItem[];
//   drop items whose section or page is off (visitors); keep with hidden:true in preview.
export const SECTION_LABELS: Record<SectionKey, string>;               // admin UI labels
export const PAGE_LABELS: Record<PageKey, string>; export const ITEM_LABELS: Record<ItemKey, string>;
```

### 3.3 Server module `lib/visibility.ts` (P1)
```ts
import "server-only";
export const VISIBILITY_TAG = "site-visibility";
export async function getVisibility(): Promise<Visibility>;     // "use cache"; cacheTag(VISIBILITY_TAG); cacheLife("hours");
                                                                 // not configured / read error → defaultVisibility() (fail open, log)
export async function getVisibilityRecord(): Promise<VisibilityRecord>; // uncached, throws StoreUnavailableError
export async function saveVisibility(v: Visibility, by: string): Promise<VisibilityRecord>;
```
Firestore doc `settings/visibility`:
`{ pages: {experiences, studio}, sections: {"home.works": bool, ...}, works: {[id]: bool}, items: {statusBadge: bool}, updatedAt: serverTimestamp, updatedBy: email }`.
Flat dotted keys stored as map field names under `sections` (use `set()` with the whole object, never
`update()` with dotted paths, because dots there mean nesting).
Same pattern as `lib/content.ts`; `firestore.rules` `settings/{docId}` already denies clients (admin SDK only).

### 3.4 Nav (`content/site.ts`, P2) — replaces `nav`
```ts
export const navByPage: Record<SectionPage, readonly NavItem[]> = {
  home:        [{ label: "Experiences", href: "/experiences", page: "experiences", section: "home.experiencesSpotlight" },
                { label: "Studio", href: "/studio", page: "studio" },
                { label: "Works", href: "#works", section: "home.works" },
                { label: "Founders", href: "#founders", section: "home.founders" },
                { label: "Contact", href: "#contact", section: "home.contact" }],
  studio:      [{ label: "Home", href: "/" },
                { label: "Services", href: "#services", section: "studio.services" },
                { label: "Process", href: "#process", section: "studio.process" },
                { label: "FAQ", href: "#faq", section: "studio.faq" },
                { label: "Experiences", href: "/experiences", page: "experiences" }],
  experiences: [{ label: "Home", href: "/" },
                { label: "Screenings", href: "#screenings", section: "experiences.screenings" },
                { label: "Meetups", href: "#meetups", section: "experiences.meetups" },
                { label: "Merch", href: "#merch", section: "experiences.merch" },
                { label: "Studio", href: "/studio", page: "studio" }],
};
```
(`NavItem` type lives in `content/site.ts` and is re-exported by `lib/visibility-schema.ts`, to avoid a cycle.)
Note: Experiences nav item on home uses `page` only (drop the `section` above if P1 prefers; rule = item
hidden if its page OR its section is off).

### 3.5 API `app/api/admin/visibility/route.ts` (P1)
- `GET` → `await connection()`, `requireAdmin`, 200 `VisibilityRecord` (`Cache-Control: no-store`), 503 `{error}` if store down.
- `PUT` body `{ visibility: unknown }` → `requireAdmin` (origin + session, revocation checked) →
  `sanitizeVisibility` → 422 `{ error: "Some fields need fixing.", fields }` → `saveVisibility` →
  `revalidateTag(VISIBILITY_TAG, { expire: 0 })` → 200 `VisibilityRecord`. 503 on store errors.
- No DELETE needed; UI offers "Reset to defaults" = PUT `defaultVisibility()`.

### 3.6 Preview (admin) rendering (P1 proxy + `lib/preview.ts`; P2 routes; P3 `HiddenTag`)
- Public routes `/`, `/studio`, `/experiences` stay cached/static for visitors.
- `proxy.ts`: map `PREVIEW = { "/": "/preview", "/studio": "/preview/studio", "/experiences": "/preview/experiences" }`.
  1. `/admin/*` guard unchanged.
  2. Resolve `admin` once per request: only when the `__session` cookie exists AND the path is in
     `PREVIEW`, starts with `/preview`, or maintenance is on (`verifyAdminSession(cookie, { checkRevoked: false })`).
  3. `/preview*` and not admin → `new NextResponse(null, { status: 404 })` (or rewrite to a 404 page).
  4. Maintenance on and not admin → existing 503 rewrite (unchanged).
  5. Admin and path in `PREVIEW` → `NextResponse.rewrite(url with pathname = PREVIEW[path], search kept)`,
     set header `Cache-Control: private, no-store`; set/clear `eu_maint` exactly as today.
  6. Otherwise `NextResponse.next()` (clear `eu_maint` when maintenance is off, as today).
- `lib/preview.ts`: `export async function requirePreviewAdmin(): Promise<AdminUser>` — reads `cookies()`,
  `verifyAdminSession(..., { checkRevoked: false })`, calls `notFound()` if null. Defence in depth.
- Preview pages: `await requirePreviewAdmin()` inside a `<Suspense>`-wrapped async child (cacheComponents:
  runtime data must sit under Suspense), then render the same view with `preview`.
- Views: `HomeView({ preview }: { preview: boolean })`, `StudioView(...)`, `ExperiencesView(...)`.
  Each awaits `getSiteContent()` + `getVisibility()` (both cached) and uses 3.2 helpers.
  Visitor page hidden → `notFound()` (in the public `app/studio/page.tsx` / `app/experiences/page.tsx`,
  via `pageShown(...) === null`). Preview of a hidden page → render with a page-level `<HiddenTag>` banner.
- `components/ui/HiddenTag.tsx` (P3):
  `export function HiddenTag({ children, label = "Hidden from visitors", inline = false }: { children?: React.ReactNode; label?: string; inline?: boolean })`
  — block mode wraps children in a relative box with a dashed gold outline and a small mono-caps pill
  top-left; `inline` mode renders just the pill (for cards, nav items, badge). Purely visual, no client JS.

### 3.7 Content schema additions (`lib/content-schema.ts`, P2)
```ts
// EditableContent gains:
experiences: {
  eyebrow: string; headline: string; intro: string;                         // page hero
  screenings: { title: string; body: string };
  meetups:    { title: string; body: string };
  merch:      { title: string; body: string };
  cta:        { headline: string; body: string };
  spotlight:  { eyebrow: string; headline: string; body: string; linkLabel: string }; // home card
};
// SiteContent gains `experiences: EditableContent["experiences"]` (same shape).
```
- Limits: titles/eyebrow/headline/linkLabel `LIMITS.short`, bodies/intro `LIMITS.medium`; all required.
- `mergeSaved` merges `experiences` per sub-object over defaults (old saved docs without it keep working).
- Works `url`: accept `https://…` OR an internal path matching `^/[a-z0-9\-/]*$` (needed for `/experiences`).
  Works.tsx opens internal paths same-tab (no `target=_blank`).
- Admin Content page: new "EUTOPIA Experiences" fieldset using the existing field components/error paths
  (`experiences.screenings.title`, ...).
- Default copy (P2 writes, factual only, no stats/partners/reviews, never SeatSight or Navina):
  eyebrow "EUTOPIA Experiences", headline "Experiential entertainment & fandom commerce",
  intro about screenings, meetups and merch drops for fans (state it is in development),
  one plain sentence per block, CTA to get in touch. Studio card text (not editable) lives in `content/site.ts`.
- Other `content/site.ts` changes: hero headline/subtitle broadened ("we build ventures, brands,
  experiences and digital products"); `fandom-fest` → name "EUTOPIA Experiences", oneLiner
  "Experiential Entertainment & Fandom Commerce", url "/experiences"; Chat oneLiner WhatsApp line removed
  (use "" — oneLiner is optional in the validator); `studioStory` label for fandom-fest → "EUTOPIA Experiences"
  (HTML label only; video untouched); branding track steps → Discovery & audit, Strategy & naming,
  Identity design, Guidelines & assets, Rollout (keep `start/end` within `weeks`, factual summaries).

### 3.8 Section component props (P3; P2 calls them)
- `TopBar({ nav, status }: { nav: NavItem[]; status: string | null })` — `status === null` hides the badge;
  `#hash` hrefs drive the active-section observer, `/path` hrefs are plain links; brand link → `/` (or `#home` on home);
  items with `hidden` render with `<HiddenTag inline>`.
- `Hero({ hero, works })`, `StudioScene({ works })`: `works: ShownWork[]`; timeline omits chapters whose work
  is absent, keeps `active` index mapped by `workId` (video chapters are still 4 × 8 s).
- `Works({ works }: { works: ShownWork[] })` — hidden cards get an inline tag.
- `Contact({ cta, status })` — `status: string | null` (null hides the badge).
- `Founders({ founders })` — mobile (< md): icon links (`BrandIcons`) with aria-labels, tap targets ≥ 44 px;
  QR codes only `md:` and up.
- `AskAi()` — each target shows its inline SVG mark from `BrandIcons` (`aiMark(name)`), `aria-hidden`.
- Section DOM ids (anchor contract): `home, works, trailer, founders, askai, contact, services, about(WhyUs), process,
  faq, experiences-spotlight, studio-card, screenings, meetups, merch`. P3 adds missing ids
  (Founders, Services, Trailer, AskAi); P2 uses these ids in new sections.
- `app/globals.css`: `section[id] { scroll-margin-top: 6rem; }` (tune for the floating header; smaller under `sm`).
- Process: left step labels `sticky left-0` with an opaque surface background inside the horizontal scroller.

---

## 4. Risks
1. Saved overrides mask new defaults: if `settings/content` already holds `hero` or `works.fandom-fest`, the new
   hero copy / rename will NOT show. After deploy: edit in /admin → Content or Reset. (P2 notes it in the README/brief.)
2. Proxy cost and caching: every request with `__session` on /, /studio, /experiences now verifies the cookie
   (no revocation check, local JWT verify). The rewrite response must be `private, no-store` so a CDN never
   stores an admin preview under a public URL. Visitors without the cookie take the existing fast path.
3. cacheComponents: preview pages read cookies → must sit under `<Suspense>`; `notFound()` from a cached
   public page must re-run after `revalidateTag(VISIBILITY_TAG)` — wave 2 verifies with `npm run build` + toggle test.
4. Hero video still shows Chat/Portfolio chapters (baked in); hiding those works only removes the HTML timeline labels.
5. Shared-file hotspots: `content/site.ts` (P2 only; P1/P3 code against 3.1/3.4), `TopBar.tsx` (P3 only; P2 passes props).
   `nav` export is removed → P3's TopBar must switch to the `nav` prop in the same wave (build breaks otherwise).
6. Firestore dotted keys under `sections` (see 3.3): always write the whole doc with `set()`.
