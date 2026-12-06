# EUTOPIA VENTURES site — Brief
## What it is
Marketing site + founder booking flow + admin panel for EUTOPIA VENTURES (Kolkata digital-product studio).
Next.js (App Router) · TypeScript · Tailwind · Framer Motion · Firebase (Auth + Firestore) · Resend · Vercel. Black + gold foil identity.

## How to run
(after scaffold) `npm i` · `cp .env.example .env.local` · `npm run dev` · `npm run encode:trailer` (ffmpeg-static)
DB: create Firestore (asia-south1), deploy `firestore.rules` (console or `firebase deploy --only firestore`), run `npm run admins:sync` to set admin claims.

## Key files (planned)
- `content/site.ts` — ALL editable content (works, FAQ, founders, links, email, process, services)
- `app/(site)/page.tsx` — landing; `components/sections/*` — one file per section
- `components/hero/StudioScene.tsx` (+ hero-scene.css) — SVG night studio, 3 parallax layers, idle CSS anims; founders are `<g transform>` groups
- `components/ui/{Buttons,Clock}.tsx` — LetsTalkButton/FoilButton, useNow/TimeIn · `components/layout/TopBar.tsx`
- `components/booking/*` — Let's talk modal (3 steps); `app/book/page.tsx` mobile
- `app/api/bookings/*`, `lib/slots.ts` — slot calc, booking insert, Resend emails, calendar hook
- `app/admin/*` — login, bookings, availability, content (read-only), maintenance toggle
- `proxy.ts` (Next 16 name for middleware) — admin page guard + maintenance gate (cached flag, admin bypass, /admin always reachable)
- `firestore.rules` + `firestore.indexes.json` — access rules · `lib/firebase/{client,admin}.ts`
- `scripts/set-admin-claims.mjs` — admin claim from `ADMIN_EMAILS` · `scripts/encode-trailer.mjs`

## Status — milestone 1: public site (pieces 1-13)
- [x] 1 Scaffold: Next+TS+Tailwind+FM, fonts (Clash/Satoshi/JetBrains, next/font/local), tokens, grain, `content/site.ts`, git init
- [x] 2 Brand: EU monogram redrawn as SVG + gold foil gradient + hover sheen
- [x] 3 Glass top bar (blur, gold hairline, shrink on scroll, active link, status pill, Let's talk)
- [x] 4 Hero: SVG night studio, Sayan + Debanjan from behind, monitor + PC tower, wall logo, idle anims
- [x] 5 Services strip (foil marquee, static list under reduced motion)
- [x] 6 Selected Works: sticky stacking cards (SkyHaze, Fandom Fest, EUTOPIA Chat, Portfolio Maker)
- [x] 7 Trailer: H.264 faststart MP4 + WebM + poster, lazy muted loop, full player modal w/ sound
- [x] 8 Why us (4 real points)
- [x] 9 Process: week Gantt + project-type tabs
- [x] 10 Founders cards
- [x] 11 FAQ accordion (pricing = TODO)
- [x] 12 Ask your AI (verified prefill URLs, clipboard fallback)
- [x] 13 CTA + Footer (Kolkata clock large + visitor clock)
- [x] 14 Firebase: client + admin SDK, Firestore rules + indexes, `.env.example`
- [x] 15 Booking UI: founder → calendar/slots (IST + local) → details
- [x] 16 Booking API: availability → slots, booking doc id = founder+slot, created in a transaction (no double-booking), Resend to both, GCal hook stub
- [x] 17 Admin auth: Firebase Auth + session cookie, `ADMIN_EMAILS` allowlist → custom claim (server check + Firestore rules)
- [x] 18 Admin: bookings view/cancel, weekly hours, blocked dates, Meet link, content view
- [x] 19 Maintenance mode: middleware, branded page, toggle API (Firestore rules + server check), admin banner
- [x] 20 README, reduced-motion audit, Lighthouse 90+ pass, final integration check

## Next steps
Milestone 1 code complete (2026-12-07). Waiting on the founders: create Firestore (asia-south1) + deploy rules/indexes, enable Google sign-in provider, add RESEND_API_KEY + domain, click-test Ask-AI links (Claude/Gemini/Grok use copy fallback), fill TODOs in content/site.ts (Fandom Fest one-liner, years, bios, photos, pricing FAQ, real weekly hours), real Lighthouse run (blocked here). Then: Google Calendar integration (lib/calendar.ts stub), deploy to Vercel.

## Gotchas
- No clean logo file: only the foil mockup photo. `Downloads/FINAL_LOGO.png` is an unrelated (INTI) logo. → redraw EU monogram as SVG.
- Trailer = SkyHaze product trailer, 99 s, 1080p30, 40 MB (`Downloads/EUTOPIA trailer v4.mp4`). ffmpeg not on PATH → use `ffmpeg-static` devDependency.
- No fake content: no ratings/reviews/stats/awards; unknown facts stay out or are marked TODO in `content/site.ts`.
- Commits as Sayan only, no co-author lines. Git identity not set globally → set repo-local. Don't push.
- Inspired by cosmos.studio structure only; own fonts, colours and copy.
- Backend switched Supabase → Firebase (user's choice, 2026-12-06). "RLS" requirement = Firestore Security Rules. API routes run on Vercel, so no Cloud Functions / Blaze plan needed.
- Content answers (Q&A PDF, 2026-12-06): email team.eutopiaventures@gmail.com; no domain yet; SkyHaze Live 2026 (YouTube free / Spotify Premium on request); Fandom Fest + Chat in development, Portfolio Maker planning; years/one-liners TODO. Sayan: linkedin.com/in/sayanm24, github.com/sayanm24, instagram.com/sayanm.24. Debanjan: no links yet. Looks: Debanjan short hair; Sayan medium-long with fade.
- Next 16.5: `cacheComponents` on by default (dynamic data needs Suspense); read `node_modules/next/dist/docs/` before using new APIs (AGENTS.md). Tailwind v4: tokens in `app/globals.css` `@theme`, custom `@utility` (text-foil, sheen, hairline, eyebrow).
- Fontshare FFL: self-hosting on our own site is OK; NOT OK to offer these fonts inside a product to third parties (matters for Portfolio Maker).
- Screenshots: puppeteer-core + installed Chrome (scratchpad `shot.js`); in Git Bash set MSYS_NO_PATHCONV=1 and pass C:/ paths.
- SVG anim gotcha: only give `transform-box: fill-box` to animated classes; it breaks `rotate(a cx cy)` attributes elsewhere.
- Variable fonts + `-webkit-text-stroke` show overlapping glyph contours; use foil fill instead of outline text.
- Works cards hide TODO one-liners and null years automatically (`isTodo` in Works.tsx); visuals are abstract line art until real screenshots exist.
- Heredocs in Git Bash collapse `\` → `\`: write files with backslashes (regex, escapes) via the Write tool.
- Booking backend not tested live: Firestore API disabled on project eutopia-ventures as of 2026-12-07. UI tested with mocked API in puppeteer; slot/validation/ics logic covered by `npm test`.
- Headless Chrome: the first page in a fresh browser has a ~3–5 s FCP regardless of throttling; measure on a second navigation.
- Prerender (cacheComponents) rejects `new Date()`/`Date.now()` during render in client components: read clocks in effects.
