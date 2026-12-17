# EUTOPIA VENTURES site — Brief
## What it is
Marketing site + founder booking flow + admin panel for EUTOPIA VENTURES (Kolkata digital-product studio).
Next.js 16.5 (App Router) · TypeScript · Tailwind 4 · Framer Motion · Firebase (Auth + Firestore) · Resend · Vercel. Black + gold foil identity.

## How to run
`npm i` · `cp .env.example .env.local` · `npm run dev` · `npm test` · `npm run admins:sync`. Setup steps: README "One-time setup".

## Key files
- `content/site.ts`: ALL editable content
- `app/page.tsx` + `components/sections/*`: one file per section · `components/hero/StudioScene.tsx`: hero video + story timeline (chapters in `studioStory`, `content/site.ts`)
- `components/booking/*`, `app/book`: Let's talk flow · `app/api/bookings/*`, `lib/{slots,db,email,ics,calendar}.ts`
- `app/admin/*`, `app/api/admin/*`, `lib/auth.ts`: admin (bookings, availability, content view, maintenance)
- `proxy.ts` (Next 16 name for middleware): admin guard + maintenance gate
- `firestore.rules`, `firestore.indexes.json`, `firebase.json` · `lib/firebase/{client,admin}.ts`
- `scripts/*.mjs` · `tests/*.test.ts`

## Status
- Work from 2026-12-08 on is uncommitted (check git status).
- [x] M1 (12-07): all sections, Firebase, booking UI/API, admin panel, maintenance.
- [x] 12-08: hardening; founder QR codes with brand logos (`components/ui/QrCode.tsx`); Nexa Serif display font; Firestore settings() fix. Fixes logged in `BUG_LOG.md` (local).
- [x] Restructure: `/` hub, `/studio`, `/experiences` (text editable in admin Content). `/admin/visibility` switches (`settings/visibility`, tag `site-visibility`). Admins proxied to `/preview/*` (no-store; 404 for visitors). Saved `settings/content` overrides can mask new defaults.
- [x] Sidebar (`components/layout/Sidebar.tsx`): hover opens, click pins, bulge follows mouse, `.beside-rail` pushes content. Join → `POST /api/join` → `joinRequests`. Flip business card (`components/ui/BusinessCard.tsx`) in hero (`home.cardShowcase`).
- Out of scope (user decision): domain change, founder bios, SeatSight/Navina.
- [x] 12-09: email via Gmail SMTP or Resend; resend-confirmation + cancel/reject; site writing editable in admin Content; Debanjan Instagram removed; nav "Cinema Fan Expo" / "In theatre merch showcase".
- [x] 12-09: Join moved to /studio; announcement popup/banner (`components/announce/*`, also /studio + /experiences); card swipe-flip; smaller hero headline; founder links with name + QR/Word (`Social.show`); Udyam line (`site.udyam`) above © bar.
- [x] Glass screen: fixed photo backdrop + matte-black pane (`layout/Screen.tsx`, `.screen`, `tile`).
- [x] 12-10: sidebar scroll-spy; inward liquid-glass edge; work cards use real images (`Work.image`, cover|contain); founder names off hero video; mobile fixes.
- [x] 12-11: /experiences merch photo after 3 cards (`ExperiencesShowcase`, public/media/experiences/merch-showcase.jpg; AI-looking with Marvel branding: flagged to user). Desktop pane glass = one sticky layer (`layout/PaneGlass.tsx`, `.pane-glass-stack`, water edge `.pane-water`, frost `.pane-blur-1..4`) bulging into sidebar dent (`layout/edge.ts`); phones keep `.screen` layers.
- [x] 12-18: hero video → rainy-night version (3 chapters: SkyHaze 0 s, Experiences 10.5 s, Portfolio 21 s; Chat chapter dropped). Timings = `start` in `studioStory`.
- 2026-12-11: main pane glass lighter blur, liquid rim, mouse-following shine (PaneGlass.tsx, globals.css).

## Next steps
Set NEXT_PUBLIC_SITE_URL before deploy (the card QR points to it). Waiting on the founders: create Firestore (asia-south1) + publish rules/index, enable Google sign-in, add RESEND_API_KEY (+ domain / EMAIL_FROM), click-test Ask-AI links, fill TODOs in content/site.ts (Fandom Fest one-liner + tags, years, Chat name, bios, photos, pricing FAQ), set real hours in /admin, real Lighthouse run. Then: Google Calendar integration (lib/calendar.ts stub), deploy to Vercel.

## Gotchas
- Hero loop 32 s, 3 chapters (starts in `studioStory`). Source = Sayan's `Eutopia-Rainy-Night-Wide.mp4` (2560×1536) → studio.mp4/webm 1920×1152, studio-sm 1120×672, poster = frame 0. Old Blender source `scripts/studio-scene/` no longer matches.
- No clean logo file → EU monogram redrawn as SVG (`Downloads/FINAL_LOGO.png` is unrelated).
- Trailer = SkyHaze (`Downloads/EUTOPIA trailer v4.mp4`); ffmpeg via `ffmpeg-static`.
- No fake content: no ratings/reviews/stats/awards; unknown facts stay null/TODO in `content/site.ts`.
- Commits as Sayan only (repo-local identity), no co-author lines. Don't push.
- Backend Firebase (user's choice); "RLS" = Firestore rules; API on Vercel, no Blaze.
- Content facts: email team.eutopiaventures@gmail.com; no domain yet; SkyHaze live 2026; Fandom Fest + Chat in development, Portfolio Maker planning. Sayan: linkedin/in/sayanm24, github/sayanm24, instagram/sayanm.24. Debanjan: github/debanjannnn05, instagram/proudly_nthdimensional.
- Next 16.5: `cacheComponents` on (dynamic data needs Suspense/`connection()`); prerender rejects `new Date()` in render (read clocks in effects). Read `node_modules/next/dist/docs/` before new APIs.
- Tailwind 4: tokens in `app/globals.css` `@theme`; custom utilities text-foil, sheen, hairline, eyebrow.
- Fontshare FFL: self-host OK, not inside Portfolio Maker. Own fonts, colours, copy (cosmos.studio = structure only).
- Display font Nexa Serif = TRIAL build (`app/fonts/NexaSerif-*.woff2`): buy a web licence and swap before deploy.
- Screenshots: puppeteer-core + Chrome; Git Bash: MSYS_NO_PATHCONV=1, C:/ paths.
- SVG: `transform-box: fill-box` only on animated classes. Variable font + text-stroke glitches → foil fill. Git Bash heredocs eat backslashes → use the Write tool.
- Backend not tested live (Firestore API disabled as of 2026-12-07); UI tested with a mocked API, logic by `npm test`.
- Vercel: firebase-admin is ESM-only → needs Node >=22.12 (`engines` in package.json). Admin Content editor saves to settings/content, merged via `lib/content.ts` (cached, tag site-content).
