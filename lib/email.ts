import "server-only";
import { Resend } from "resend";
import { booking as bookingCopy, founders, site } from "@/content/site";
import { buildIcs } from "@/lib/ics";
import { IST } from "@/lib/slots";
import type { Booking } from "@/lib/types";
import type { JoinInput } from "@/lib/validate";

const apiKey = process.env.RESEND_API_KEY;
const from = process.env.EMAIL_FROM || `${site.name} <onboarding@resend.dev>`;
const notify = process.env.BOOKING_NOTIFY_EMAIL || site.email;

export const emailConfigured = Boolean(apiKey);

const when = (iso: string, timeZone: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone, weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false, timeZoneName: "short" }).format(new Date(iso));

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function layout(title: string, body: string) {
  return `<!doctype html><html><body style="margin:0;background:#0d0d0e;padding:32px 16px;font-family:Helvetica,Arial,sans-serif;color:#ede6d6">
<table role="presentation" width="100%" style="max-width:560px;margin:0 auto;background:#17171a;border:1px solid #3a3122;border-radius:20px">
<tr><td style="padding:32px">
<p style="margin:0 0 24px;font-size:12px;letter-spacing:3px;color:#d4a94f">${site.name}</p>
<h1 style="margin:0 0 16px;font-size:24px;font-weight:600;color:#ede6d6">${title}</h1>
${body}
<p style="margin:32px 0 0;font-size:12px;color:#9c9488">${site.name} · ${site.location} · <a href="mailto:${site.email}" style="color:#d4a94f">${site.email}</a></p>
</td></tr></table></body></html>`;
}

const row = (k: string, v: string) => `<tr><td style="padding:6px 16px 6px 0;color:#9c9488;font-size:14px;vertical-align:top">${k}</td><td style="padding:6px 0;font-size:14px;color:#ede6d6">${v}</td></tr>`;

function details(b: Booking, tz: string) {
  const founder = founders.find((f) => f.id === b.founder)!;
  return `<table role="presentation" style="margin:8px 0 0">
${row("With", esc(founder.name))}
${row("When", esc(when(b.start, tz)))}
${tz !== IST ? row("In Kolkata", esc(when(b.start, IST))) : ""}
${row("Length", `${bookingCopy.durationMinutes} minutes, ${bookingCopy.medium}`)}
${b.meetLink ? row("Join", `<a href="${esc(b.meetLink)}" style="color:#f3d98e">${esc(b.meetLink)}</a>`) : row("Join", "We’ll send the Meet link before the call.")}
</table>`;
}

function ics(b: Booking, cancel = false) {
  const founder = founders.find((f) => f.id === b.founder)!;
  const content = buildIcs({
    uid: b.id,
    start: b.start,
    end: b.end,
    title: `${site.shortName} × ${b.name}: intro call with ${founder.firstName}`,
    description: `${bookingCopy.intro}\n\n${b.meetLink ?? "Meet link to follow."}`,
    location: b.meetLink,
    method: cancel ? "CANCEL" : "REQUEST",
    status: cancel ? "CANCELLED" : "CONFIRMED",
  });
  return { filename: cancel ? "cancelled.ics" : "invite.ics", content: Buffer.from(content).toString("base64") };
}

/** Sends both confirmation emails. Never throws: returns whether the visitor's email went out. */
export async function sendBookingEmails(b: Booking): Promise<boolean> {
  if (!apiKey) {
    console.warn(`[email] RESEND_API_KEY not set; skipped booking emails for ${b.id}`);
    return false;
  }
  const resend = new Resend(apiKey);
  const founder = founders.find((f) => f.id === b.founder)!;
  const [visitor, team] = await Promise.allSettled([
    resend.emails.send({
      from,
      to: b.email,
      replyTo: site.email,
      subject: `You're booked: call with ${founder.firstName} from ${site.shortName}`,
      html: layout(
        `See you soon, ${esc(b.name.split(" ")[0])}`,
        `<p style="margin:0 0 8px;line-height:1.6;color:#c9c1b2">${esc(bookingCopy.intro)}</p>${details(b, b.timeZone)}
<p style="margin:24px 0 0;font-size:14px;line-height:1.6;color:#9c9488">Need to change it? Reply to this email.</p>`,
      ),
      attachments: [ics(b)],
    }),
    resend.emails.send({
      from,
      to: notify,
      replyTo: b.email,
      subject: `New booking: ${b.name} with ${founder.firstName}, ${when(b.start, IST)}`,
      html: layout(
        `New call with ${esc(founder.firstName)}`,
        `${details(b, IST)}
<table role="presentation" style="margin:16px 0 0">
${row("Name", esc(b.name))}
${row("Email", `<a href="mailto:${esc(b.email)}" style="color:#f3d98e">${esc(b.email)}</a>`)}
${b.company ? row("Company", esc(b.company)) : ""}
${row("Their time zone", esc(b.timeZone))}
</table>
<p style="margin:16px 0 0;padding:16px;border-radius:12px;background:#0d0d0e;line-height:1.6;white-space:pre-wrap">${esc(b.message)}</p>`,
      ),
      attachments: [ics(b)],
    }),
  ]);
  for (const r of [visitor, team]) {
    if (r.status === "rejected") console.error("[email]", r.reason);
    else if (r.value.error) console.error("[email]", r.value.error);
  }
  return visitor.status === "fulfilled" && !visitor.value.error;
}

export async function sendCancellationEmails(b: Booking) {
  if (!apiKey) {
    console.warn(`[email] RESEND_API_KEY not set; skipped cancellation emails for ${b.id}`);
    return false;
  }
  const resend = new Resend(apiKey);
  const founder = founders.find((f) => f.id === b.founder)!;
  const res = await resend.emails
    .send({
      from,
      to: [b.email, notify],
      replyTo: site.email,
      subject: `Cancelled: call with ${founder.firstName} from ${site.shortName}`,
      html: layout(
        "Your call has been cancelled",
        `<p style="margin:0 0 8px;line-height:1.6;color:#c9c1b2">We had to cancel this call. Sorry about that. Book a new time on our site, or reply to this email.</p>${details(b, b.timeZone)}`,
      ),
      attachments: [ics(b, true)],
    })
    .catch((e) => ({ error: e }));
  if (res.error) console.error("[email]", res.error);
  return !res.error;
}

/** Tells the team about a "Join" message. Never throws: returns whether it was sent. */
export async function sendJoinEmail(j: JoinInput): Promise<boolean> {
  if (!apiKey) {
    console.warn("[email] RESEND_API_KEY not set; skipped join email");
    return false;
  }
  const res = await new Resend(apiKey).emails
    .send({
      from,
      to: notify,
      replyTo: j.email,
      subject: `Wants to join: ${j.name.replace(/\s+/g, " ")}`,
      html: layout(
        `${esc(j.name)} wants to join`,
        `<table role="presentation" style="margin:8px 0 0">
${row("Email", `<a href="mailto:${esc(j.email)}" style="color:#f3d98e">${esc(j.email)}</a>`)}
${row("Does", esc(j.role))}
${j.link ? row("Work", `<a href="${esc(j.link)}" style="color:#f3d98e">${esc(j.link)}</a>`) : ""}
</table>
<p style="margin:16px 0 0;padding:16px;border-radius:12px;background:#0d0d0e;line-height:1.6;white-space:pre-wrap">${esc(j.message)}</p>`,
      ),
    })
    .catch((e) => ({ error: e }));
  if (res.error) console.error("[email]", res.error);
  return !res.error;
}
