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
- [x] Milestone 1 (2026-12-07): all sections, Firebase, booking UI + API, admin panel, maintenance.
- [x] 2026-12-08 (all uncommitted): hardening pass; founder QR codes with brand logos (`components/ui/QrCode.tsx`); Nexa Serif display font; Firestore settings() fix. Every fix goes in `BUG_LOG.md` (local, git-excluded).
- [x] Restructure: `/` hub, `/studio`, `/experiences` (text editable in admin Content). `/admin/visibility` switches (`settings/visibility`, tag `site-visibility`, defaults in content/site.ts). Admins rewritten by proxy to `/preview/*` (no-store, 404 for visitors), hidden parts tagged. Saved `settings/content` overrides can mask new defaults.
- [x] Sidebar (`components/layout/Sidebar.tsx`, one `nav` in content/site.ts, Join under Studio): rail opens on hover (click pins), straight edge at rest, bulge follows the mouse, open panel pushes `.beside-rail` content (`html[data-side-open]`). Join form → `POST /api/join` → Firestore `joinRequests`. 3D flip business card (`components/ui/BusinessCard.tsx`, phones as Morse in `cardMorse`) sits in the hero (switch `home.cardShowcase`).
- Out of scope by user decision: domain change, hero video, founder bios, SeatSight/Navina.
- [x] 2026-12-09 (uncommitted): email via Gmail SMTP (nodemailer, SMTP_USER/SMTP_PASS) or Resend; admin bug sweep (BUG_LOG 11-14); resend-confirmation + cancel/reject; all site writing editable in admin Content (sections, whyUs, process, join, studioCard, nav labels, founder role); Debanjan Instagram removed; "Cinema Fan Expo" nav / "In theatre merch showcase".
- [x] 2026-12-09: Join moved to /studio (studio.join); announcement (`announcement` in content schema, mode off|popup|banner, components/announce/*); card swipe-flip; card back = original layout with QrGold (glossy foil, EU logo, follows --shine; QrTicket "Scan me!" stub kept unused); smaller hero headline. Not yet clicked through in a phone browser.
- [x] 2026-12-09 (uncommitted): pop-up also on /studio + /experiences; founder links get name + QR/Word choice (`Social.show`); footer Udyam line (`site.udyam` UDYAM-WB-10-0236751) above the © bar.
- [x] Glass screen: fixed photo backdrop + matte-black glass pane (`layout/Screen.tsx`; `.screen`, `tile` in globals.css).

## Next steps
Set NEXT_PUBLIC_SITE_URL before deploy (the card QR points to it). Waiting on the founders: create Firestore (asia-south1) + publish rules/index, enable Google sign-in, add RESEND_API_KEY (+ domain / EMAIL_FROM), click-test Ask-AI links, fill TODOs in content/site.ts (Fandom Fest one-liner + tags, years, Chat name, bios, photos, pricing FAQ), set real hours in /admin, real Lighthouse run. Then: Google Calendar integration (lib/calendar.ts stub), deploy to Vercel.

## Gotchas
- Hero loop 32 s = 4 × 8 s chapters, baked in (screen UI changes = re-composite; timeline labels are live HTML). Source `scripts/studio-scene/` (Blender bpy).
- No clean logo file → EU monogram redrawn as SVG (`Downloads/FINAL_LOGO.png` is unrelated).
- Trailer = SkyHaze (`Downloads/EUTOPIA trailer v4.mp4`); ffmpeg via `ffmpeg-static`.
- No fake content: no ratings/reviews/stats/awards; unknown facts stay null/TODO in `content/site.ts`.
- Commits as Sayan only (repo-local identity), no co-author lines. Don't push.
- Backend Firebase (user's choice); "RLS" = Firestore rules; API on Vercel, no Blaze.
- Content facts: email team.eutopiaventures@gmail.com; no domain yet; SkyHaze live 2026; Fandom Fest + Chat in development, Portfolio Maker planning. Sayan: linkedin/in/sayanm24, github/sayanm24, instagram/sayanm.24. Debanjan: github/debanjannnn05, instagram/proudly_nthdimensional.
- Next 16.5: `cacheComponents` on (dynamic data needs Suspense/`connection()`); prerender rejects `new Date()` in render → read clocks in effects. Read `node_modules/next/dist/docs/` before new APIs.
- Tailwind 4: tokens in `app/globals.css` `@theme`; custom utilities text-foil, sheen, hairline, eyebrow.
- Fontshare FFL: self-host OK, not inside Portfolio Maker. Own fonts, colours, copy (cosmos.studio = structure only).
- Display font Nexa Serif = TRIAL build (`app/fonts/NexaSerif-*.woff2`): buy a web licence and swap before deploy. Clash Display still baked into the hero video.
- Screenshots: puppeteer-core + Chrome; Git Bash: MSYS_NO_PATHCONV=1, C:/ paths.
- SVG: `transform-box: fill-box` only on animated classes. Variable font + text-stroke glitches → foil fill. Git Bash heredocs eat backslashes → use the Write tool.
- Backend not tested live (Firestore API disabled as of 2026-12-07); UI tested with a mocked API, logic by `npm test`.
- Vercel: firebase-admin is ESM-only → needs Node >=22.12 (`engines` in package.json); older Node gives ERR_REQUIRE_ESM 500s on every page (proxy imports it). Admin Content editor saves to settings/content, merged via `lib/content.ts` (cached, tag site-content).
