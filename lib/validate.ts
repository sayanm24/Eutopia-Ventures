import type { FounderId } from "@/content/site";
import { founderIds } from "@/lib/slots";

export interface BookingInput {
  founder: FounderId;
  start: string;
  name: string;
  email: string;
  company: string | null;
  message: string;
  timeZone: string;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validTz(tz: string) {
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** Parses and validates the booking form. Returns field errors keyed by field name. */
export function parseBooking(body: unknown): { ok: true; data: BookingInput } | { ok: false; errors: Record<string, string> } {
  const b = (body ?? {}) as Record<string, unknown>;
  const str = (k: string, max: number) => (typeof b[k] === "string" ? (b[k] as string).trim().slice(0, max) : "");
  const errors: Record<string, string> = {};

  const founder = str("founder", 40) as FounderId;
  if (!founderIds.includes(founder)) errors.founder = "Pick who you’d like to talk to.";
  const start = str("start", 40);
  if (!start || Number.isNaN(Date.parse(start)) || new Date(start).toISOString() !== start) errors.start = "Pick a time.";
  const name = str("name", 100);
  if (name.length < 2) errors.name = "Please enter your name.";
  const email = str("email", 200).toLowerCase();
  if (!EMAIL.test(email)) errors.email = "Please enter a valid email.";
  const company = str("company", 120) || null;
  const message = str("message", 2000);
  if (message.length < 10) errors.message = "Tell us a little about your project (10+ characters).";
  const tz = str("timeZone", 64);
  const timeZone = tz && validTz(tz) ? tz : "Asia/Kolkata";

  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, data: { founder, start, name, email, company, message, timeZone } };
}

export interface JoinInput {
  name: string;
  email: string;
  role: string;
  link: string | null;
  message: string;
}

/** Parses and validates the "Join" form. Links must be http(s). */
export function parseJoin(body: unknown): { ok: true; data: JoinInput } | { ok: false; errors: Record<string, string> } {
  const b = (body ?? {}) as Record<string, unknown>;
  const str = (k: string, max: number) => (typeof b[k] === "string" ? (b[k] as string).trim().slice(0, max) : "");
  const errors: Record<string, string> = {};

  const name = str("name", 100);
  if (name.length < 2) errors.name = "Please enter your name.";
  const email = str("email", 200).toLowerCase();
  if (!EMAIL.test(email)) errors.email = "Please enter a valid email.";
  const role = str("role", 120);
  if (role.length < 2) errors.role = "Tell us what you do.";
  const message = str("message", 2000);
  if (message.length < 10) errors.message = "Tell us a little more (10+ characters).";
  let link: string | null = str("link", 300) || null;
  if (link) {
    if (!/^[a-z][a-z\d+.-]*:/i.test(link)) link = `https://${link}`;
    const url = URL.canParse(link) ? new URL(link) : null;
    if (!url || !/^https?:$/.test(url.protocol) || !url.hostname.includes(".")) errors.link = "Please enter a web link.";
    else link = url.href;
  }

  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, data: { name, email, role, link, message } };
}
