# EUTOPIA VENTURES site — Brief
## What it is
Marketing site + founder booking flow + admin panel for EUTOPIA VENTURES (Kolkata digital-product studio).
Next.js 16.5 (App Router) · TypeScript · Tailwind 4 · Framer Motion · Firebase (Auth + Firestore) · Resend · Vercel · three.js. Black + gold foil identity.

## How to run
`npm i` · `cp .env.example .env.local` · `npm run dev` (eutopia on :3001; :3000 is another project) · `npm test` · `npm run admins:sync`. Setup: README "One-time setup".

## Key files
- `content/site.ts`: ALL editable content
- `app/page.tsx` + `components/sections/*`: one file per section · `components/hero/StudioScene.tsx`: hero video + story (`studioStory`)
- `components/booking/*`, `app/book`, `app/api/bookings/*`, `lib/{slots,db,email,ics,calendar}.ts`: Let's talk flow
- `components/intro/*`: loading screen on `/`. `intro.css` = timing, camera, `--pace` (speed) · `fly-through.ts` = QR opens into the site · `state.ts` = once per tab, `/?intro` replays, `useIntroDone()` holds popups back
- `app/admin/*`, `app/api/admin/*`, `lib/auth.ts`: admin · `proxy.ts` (= middleware): admin guard + maintenance gate
- `firestore.rules`, `firestore.indexes.json`, `firebase.json` · `lib/firebase/{client,admin}.ts` · `scripts/*.mjs` · `tests/*.test.ts`

## Status
- Work from 2026-12-08 on is uncommitted (check git status). Fixes logged in `BUG_LOG.md` (local).
- [x] 12-07/08: all sections, Firebase, booking UI/API, admin, maintenance; founder QR codes (`ui/QrCode.tsx`); Nexa Serif.
- [x] Restructure: `/` hub, `/studio`, `/experiences`; `/admin/visibility`; admins proxied to `/preview/*`. Saved `settings/content` overrides can mask new defaults.
- [x] Sidebar (`layout/Sidebar.tsx`, hover opens, click pins, scroll-spy); Join on /studio → `POST /api/join`; flip business card (`ui/BusinessCard.tsx`); announcements (`components/announce/*`); Udyam line.
- [x] 12-09: email via Gmail SMTP or Resend; resend/cancel/reject; site writing editable in admin Content.
- [x] 12-10/11: work cards use real images (`Work.image`); /experiences merch photo (`ExperiencesShowcase`; Marvel branding flagged); desktop pane glass = one sticky layer (`layout/PaneGlass.tsx`, `layout/edge.ts`), phones keep `.screen`.
- [x] 12-18: hero video → rainy-night version (SkyHaze 0 s, Experiences 10.5 s, Portfolio 21 s).
- [x] 12-21: domain eutopiaventures.cv in Vercel (apex 308 → www; DNS at registrar). Work card `anime-expos` (3rd in works) + /experiences card 03 (`meetups`, retitled in admin). Hover → cherry blossoms (`ui/SakuraFall.tsx`). Click → `anime/WisteriaScene.tsx` (lazy via `WisteriaTrigger.tsx`): static wide shot, no zoom; boy's haori/trousers/hair/earrings wind-warped in shader via `tanjiro-far-mask.png` (R haori, G trousers, B hair; earrings by hook coords); petals spawn under the canopies and settle on the ground. Assets in public/media/anime. Demon Slayer art: copyright risk flagged.
- [x] 12-24: Demon Slayer scene replaced by our own "night gate" on the `anime-expos` work card and /experiences card 03. `anime/NightGateScene.tsx` = full-screen frame around `public/media/anime/night-gate.html` (self-contained; demo store link = `SITE` near its end). Card picture `night-gate.webp`. Old `wisteria-*`/`tanjiro-*` files in public/media/anime are unused.
- [x] 12-23: loading screen: card printed, both numbers keyed in Morse, email written, QR scanned (waits for page load, max 8 s), camera flies through the QR into the site. Card artwork shared via `CardFront`/`CardBack`. Card Morse fix (first dashes were cut off). The email line is only on the loader's card so far.
- Out of scope (user decision): founder bios, SeatSight/Navina.

## Next steps
Set NEXT_PUBLIC_SITE_URL=https://www.eutopiaventures.cv before deploy (card QR). Waiting on founders: Firestore (asia-south1) + rules/index, Google sign-in, RESEND_API_KEY (+ EMAIL_FROM), click-test Ask-AI links, TODOs in content/site.ts (Fandom Fest one-liner/tags, years, Chat name, bios, photos, pricing FAQ), real hours in /admin, Lighthouse. Then Google Calendar (lib/calendar.ts stub), deploy.

## Gotchas
- Hero loop 32 s; source `Eutopia-Rainy-Night-Wide.mp4` → studio.mp4/webm 1920×1152, studio-sm 1120×672. `scripts/studio-scene/` is stale.
- EU monogram is a redrawn SVG (`app/icon.svg`). Trailer = SkyHaze; ffmpeg via `ffmpeg-static`.
- No fake content: no ratings/reviews/stats/awards; unknown facts stay null/TODO.
- Commits as Sayan only (repo-local identity), no co-author lines. Don't push.
- Backend Firebase; "RLS" = Firestore rules; API on Vercel, no Blaze. Backend not tested live; logic by `npm test`.
- Content facts: team.eutopiaventures@gmail.com; SkyHaze live 2026; Fandom Fest + Chat in development, Portfolio Maker planning. Sayan: linkedin/in/sayanm24, github/sayanm24, instagram/sayanm.24. Debanjan: github/debanjannnn05, instagram/proudly_nthdimensional.
- Next 16.5: `cacheComponents` on (dynamic data needs Suspense/`connection()`); no `new Date()` in render. Read `node_modules/next/dist/docs/` before new APIs.
- Tailwind 4: tokens in `app/globals.css` `@theme`; utilities text-foil, sheen, hairline, eyebrow, tile, frost.
- Fonts: Fontshare FFL (not inside Portfolio Maker); Nexa Serif is a TRIAL build: buy web licence before deploy.
- Screenshots: puppeteer-core + Chrome (`--use-angle=swiftshader`); Git Bash: MSYS_NO_PATHCONV=1, C:/ paths; heredocs eat backslashes → Write tool.
- three.js: lazy `import("three")`; clamp rAF dt with `Math.max(0, …)`; respect reduced motion.
- CSS 3D: no walls at exactly 90° in a perspective scene (Chrome drops the card faces) and no planes almost touching (Safari shows the wrong one). The loader's card thickness is stacked sheets.
- SVG: `transform-box: fill-box` only on animated classes. Vercel: Node >=22.12 (firebase-admin ESM).
