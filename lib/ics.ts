/** Minimal iCalendar (RFC 5545) event, used for email attachments and "Add to calendar". */
export function buildIcs(e: {
  uid: string;
  start: string;
  end: string;
  title: string;
  description: string;
  location?: string | null;
  method?: "REQUEST" | "CANCEL" | "PUBLISH";
  status?: "CONFIRMED" | "CANCELLED";
}) {
  const fmt = (iso: string) => iso.replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
  const fold = (line: string) => line.match(/.{1,73}/g)!.join("\r\n ");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//EUTOPIA VENTURES//Booking//EN",
    "CALSCALE:GREGORIAN",
    `METHOD:${e.method ?? "PUBLISH"}`,
    "BEGIN:VEVENT",
    `UID:${e.uid}@eutopia-ventures`,
    `DTSTAMP:${fmt(new Date().toISOString())}`,
    `DTSTART:${fmt(e.start)}`,
    `DTEND:${fmt(e.end)}`,
    fold(`SUMMARY:${esc(e.title)}`),
    fold(`DESCRIPTION:${esc(e.description)}`),
    e.location ? fold(`LOCATION:${esc(e.location)}`) : null,
    `STATUS:${e.status ?? "CONFIRMED"}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ]
    .filter(Boolean)
    .join("\r\n");
}
