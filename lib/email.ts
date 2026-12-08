import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { Resend } from "resend";
import { booking as bookingCopy, founders, site } from "@/content/site";
import { buildIcs } from "@/lib/ics";
import { IST } from "@/lib/slots";
import type { Booking } from "@/lib/types";
import type { JoinInput } from "@/lib/validate";

const apiKey = process.env.RESEND_API_KEY;
const smtpUser = process.env.SMTP_USER;
const smtpPass = process.env.SMTP_PASS;
const useSmtp = Boolean(smtpUser && smtpPass);
const from = process.env.EMAIL_FROM || (useSmtp ? `${site.name} <${smtpUser}>` : `${site.name} <onboarding@resend.dev>`);
const notify = process.env.BOOKING_NOTIFY_EMAIL || site.email;

export const emailConfigured = useSmtp || Boolean(apiKey);

if (!useSmtp && apiKey && !process.env.EMAIL_FROM) {
  console.warn("[email] Using Resend's test sender (onboarding@resend.dev): only the Resend account owner's inbox will receive mail. Set SMTP_USER/SMTP_PASS (Gmail app password) or verify a domain and set EMAIL_FROM.");
}

type Attachment = { filename: string; content: Buffer };
type SendResult = { ok: true } | { ok: false; error: string };
type Mail = { to: string; replyTo?: string; subject: string; html: string; attachments?: Attachment[] };
type Sent = { sent: boolean; error?: string };

let transport: Transporter | undefined;
function smtp() {
  const port = Number(process.env.SMTP_PORT) || 465;
  return (transport ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port,
    secure: port === 465,
    auth: { user: smtpUser, pass: smtpPass },
  }));
}

/** Single send path: Gmail SMTP when configured, else Resend. Never throws. */
async function send(m: Mail): Promise<SendResult> {
  if (!emailConfigured) return { ok: false, error: "Email isn't configured (set SMTP_USER and SMTP_PASS, or RESEND_API_KEY)." };
  try {
    if (useSmtp) {
      await smtp().sendMail({
        from,
        to: m.to,
        replyTo: m.replyTo,
        subject: m.subject,
        html: m.html,
        attachments: m.attachments?.map((a) => ({ filename: a.filename, content: a.content, contentType: "text/calendar" })),
      });
      return { ok: true };
    }
    const res = await new Resend(apiKey).emails.send({
      from,
      to: m.to,
      replyTo: m.replyTo,
      subject: m.subject,
      html: m.html,
      attachments: m.attachments?.map((a) => ({ filename: a.filename, content: a.content.toString("base64") })),
    });
    if (res.error) {
      console.error("[email]", res.error);
      return { ok: false, error: res.error.message };
    }
    return { ok: true };
  } catch (e) {
    console.error("[email]", e);
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

const result = (r: SendResult): Sent => (r.ok ? { sent: true } : { sent: false, error: r.error });
const NOT_CONFIGURED: Sent = { sent: false, error: "Email isn't configured on the server." };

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
  return { filename: cancel ? "cancelled.ics" : "invite.ics", content: Buffer.from(content) };
}

const confirmationMail = (b: Booking): Mail => {
  const founder = founders.find((f) => f.id === b.founder)!;
  return {
    to: b.email,
    replyTo: site.email,
    subject: `You're booked: call with ${founder.firstName} from ${site.shortName}`,
    html: layout(
      `See you soon, ${esc(b.name.split(" ")[0])}`,
      `<p style="margin:0 0 8px;line-height:1.6;color:#c9c1b2">${esc(bookingCopy.intro)}</p>${details(b, b.timeZone)}
<p style="margin:24px 0 0;font-size:14px;line-height:1.6;color:#9c9488">Need to change it? Reply to this email.</p>`,
    ),
    attachments: [ics(b)],
  };
};

/** Re-sends the confirmation to the client only. Never throws. */
export async function sendConfirmationEmail(b: Booking): Promise<Sent> {
  if (!emailConfigured) return NOT_CONFIGURED;
  return result(await send(confirmationMail(b)));
}

/** Sends the client and team confirmations separately. Never throws: reports the client's mail. */
export async function sendBookingEmails(b: Booking): Promise<Sent> {
  if (!emailConfigured) {
    console.warn(`[email] email not configured; skipped booking emails for ${b.id}`);
    return NOT_CONFIGURED;
  }
  const founder = founders.find((f) => f.id === b.founder)!;
  const [visitor] = await Promise.all([
    send(confirmationMail(b)),
    send({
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
  return result(visitor);
}

export async function sendCancellationEmails(b: Booking): Promise<Sent> {
  if (!emailConfigured) {
    console.warn(`[email] email not configured; skipped cancellation emails for ${b.id}`);
    return NOT_CONFIGURED;
  }
  const founder = founders.find((f) => f.id === b.founder)!;
  const mail = {
    replyTo: site.email,
    subject: `Cancelled: call with ${founder.firstName} from ${site.shortName}`,
    html: layout(
      "Your call has been cancelled",
      `<p style="margin:0 0 8px;line-height:1.6;color:#c9c1b2">We had to cancel this call. Sorry about that. Book a new time on our site, or reply to this email.</p>${details(b, b.timeZone)}`,
    ),
    attachments: [ics(b, true)],
  };
  const [visitor] = await Promise.all([send({ ...mail, to: b.email }), send({ ...mail, to: notify })]);
  return result(visitor);
}

/** Tells the team about a "Join" message. Never throws. */
export async function sendJoinEmail(j: JoinInput): Promise<Sent> {
  if (!emailConfigured) {
    console.warn("[email] email not configured; skipped join email");
    return NOT_CONFIGURED;
  }
  return result(
    await send({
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
    }),
  );
}
