# EUTOPIA VENTURES

Marketing site, founder booking flow and admin panel for EUTOPIA VENTURES, a founder-led digital product studio in Kolkata.

Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind CSS 4 · Framer Motion · Firebase (Auth + Firestore) · Resend · Vercel.

## Run it locally

```bash
npm install
cp .env.example .env.local     # fill in the values (see below)
npm run dev                    # http://localhost:3000
```

| Script | What it does |
| --- | --- |
| `npm run dev` / `build` / `start` | Next.js dev server, production build, production server |
| `npm test` | Unit tests for slot maths, form validation and .ics output (Node's built-in test runner) |
| `npm run lint` | ESLint |
| `npm run encode:trailer -- <file.mp4>` | Re-encodes the trailer into `public/media/` with `ffmpeg-static` (no system ffmpeg needed) |
| `npm run admins:sync` | Syncs the `admin` custom claim with `ADMIN_EMAILS` |

## One-time setup

1. **Firestore**: in the Firebase console create a Firestore database (production mode, region `asia-south1`). Until it exists, booking shows an "email us" fallback and admin pages show a notice.
2. **Rules and indexes**: `firebase deploy --only firestore` (uses `firebase.json`, `firestore.rules`, `firestore.indexes.json`), or paste the rules into the console and create the index `bookings: founder ASC, start ASC`.
3. **Admin sign-in**: enable the **Google** provider in Firebase Authentication, and add your domain under Authentication → Settings → Authorized domains. Put founder emails in `ADMIN_EMAILS`. The first sign-in at `/admin/login` grants the admin claim. `npm run admins:sync` grants and revokes it in bulk.
4. **Email** (optional at first): with no domain, use Gmail: set `SMTP_USER` (your Gmail address) and `SMTP_PASS` (an app password: Google Account → Security → 2-Step Verification → App passwords), and set both in the Vercel project env vars too, then redeploy. SMTP takes priority; otherwise add `RESEND_API_KEY`. Without a verified domain, Resend's test sender only delivers to the Resend account owner, so set `EMAIL_FROM` once a domain is verified. Without a key, bookings still work and emails are skipped (logged on the server).
5. **Vercel**: import the repo and add the same environment variables. Keep `FIREBASE_PRIVATE_KEY` quoted with `\n` line breaks.

## Where things live

- `content/site.ts`: **all public text** (works, founders, FAQ, process, services, links). Values marked `TODO` are hidden on the site or shown only in development.
- `app/page.tsx` + `components/sections/*`: one file per landing-page section.
- `components/booking/*`, `app/book`: the "Let's talk" flow (modal on desktop, `/book` on mobile).
- `app/api/bookings/*`, `lib/slots.ts`, `lib/db.ts`: availability → slots, booking creation in a Firestore transaction. The document id is `founder_slotStart`, so a slot can't be double-booked.
- `lib/email.ts`, `lib/ics.ts`, `lib/calendar.ts`: confirmation and cancellation emails with calendar invites. The Google Calendar integration is a stub (TODO).
- `app/admin/*`, `app/api/admin/*`, `lib/auth.ts`: admin panel (bookings, availability, read-only content, maintenance).
- `proxy.ts`: guards `/admin` pages and serves the maintenance page when maintenance mode is on (Next 16 renamed `middleware` to `proxy`).

## Security model

- All public data access goes through API routes using the Admin SDK. `firestore.rules` closes direct client access to everyone except users with the `admin` claim.
- Admins need **both** the `admin` claim and a current entry in `ADMIN_EMAILS`. Sessions are httpOnly, `SameSite=Strict` cookies (5 days), checked in `proxy.ts` and again (with revocation) in every admin API route. Mutating admin requests must come from the site's own origin.
- Bookings: server-side validation, a hidden honeypot field, a per-IP rate limit (per instance), and slot re-validation against current availability.

## Times and zones

Founder availability is stored in IST (UTC+05:30, no DST). Visitors see slots in their own time zone with IST alongside. Emails show both.

## Content rules

Real facts only: no invented stats, reviews, client logos or awards. Unknown facts stay `null`/`TODO` in `content/site.ts`.
