"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FoilButton } from "@/components/ui/Buttons";
import { booking as copy, founders, site, type FounderId } from "@/content/site";
import { buildIcs } from "@/lib/ics";
import type { Slot } from "@/lib/types";

const IST = "Asia/Kolkata";
const ease = [0.22, 1, 0.36, 1] as const;
type Step = 1 | 2 | 3 | 4;

const dateKey = (iso: string, tz: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
const timeOf = (iso: string, tz: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(iso));
const longDate = (iso: string, tz: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: tz, weekday: "long", day: "numeric", month: "long" }).format(new Date(iso));
const tzShort = (tz: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: tz, timeZoneName: "short" }).formatToParts(new Date()).find((p) => p.type === "timeZoneName")?.value ?? tz;
const initials = (n: string) => n.split(" ").map((p) => p[0]).join("");

type Status = { kind: "idle" } | { kind: "loading" } | { kind: "error"; message: string; unavailable?: boolean };

export function BookingFlow({ initialFounder = null, onClose }: { initialFounder?: FounderId | null; onClose?: () => void }) {
  const [step, setStep] = useState<Step>(initialFounder ? 2 : 1);
  const [founder, setFounder] = useState<FounderId | null>(initialFounder);
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [day, setDay] = useState<string | null>(null);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [visitorTz, setVisitorTz] = useState(IST);
  const [showIst, setShowIst] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", company: "", message: "", website: "" });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [result, setResult] = useState<{ start: string; end: string; meetLink: string | null; emailed: boolean } | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setVisitorTz(Intl.DateTimeFormat().resolvedOptions().timeZone || IST), 0);
    return () => clearTimeout(t);
  }, []);
  const sameTz = useMemo(() => timeOf("2026-01-01T00:00:00Z", visitorTz) === timeOf("2026-01-01T00:00:00Z", IST), [visitorTz]);
  const tz = showIst || sameTz ? IST : visitorTz;
  const f = founders.find((x) => x.id === founder) ?? null;

  const loadSlots = useCallback(async (id: FounderId) => {
    setStatus({ kind: "loading" });
    setSlots(null);
    try {
      const res = await fetch(`/api/bookings/availability?founder=${id}`, { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatus({ kind: "error", message: data.error ?? "Couldn’t load times.", unavailable: res.status === 503 });
        return;
      }
      setSlots(data.slots);
      setStatus({ kind: "idle" });
    } catch {
      setStatus({ kind: "error", message: "Couldn’t reach the server. Check your connection and try again." });
    }
  }, []);

  useEffect(() => {
    if (step === 2 && founder) {
      const t = setTimeout(() => loadSlots(founder), 0);
      return () => clearTimeout(t);
    }
  }, [step, founder, loadSlots]);

  // Group slots by day in the chosen time zone
  const byDay = useMemo(() => {
    const m = new Map<string, Slot[]>();
    for (const s of slots ?? []) {
      const k = dateKey(s.start, tz);
      m.set(k, [...(m.get(k) ?? []), s]);
    }
    return m;
  }, [slots, tz]);
  const activeDay = day && byDay.has(day) ? day : (byDay.keys().next().value ?? null);

  const edit = (k: keyof typeof form) => (v: string) => {
    setForm((prev) => ({ ...prev, [k]: v }));
    setFieldErrors((prev) => Object.fromEntries(Object.entries(prev).filter(([key]) => key !== k)));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!founder || !slot) return;
    setStatus({ kind: "loading" });
    setFieldErrors({});
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, founder, start: slot.start, timeZone: visitorTz }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setResult({ start: slot.start, end: slot.end, meetLink: data.booking?.meetLink ?? null, emailed: Boolean(data.emailed) });
        setStatus({ kind: "idle" });
        setStep(4);
        return;
      }
      if (res.status === 422 && data.fields) {
        setFieldErrors(data.fields);
        setStatus({ kind: "idle" });
        return;
      }
      if (res.status === 409) {
        setSlot(null);
        setStep(2);
        setStatus({ kind: "error", message: data.error });
        return;
      }
      setStatus({ kind: "error", message: data.error ?? "Something went wrong.", unavailable: res.status === 503 });
    } catch {
      setStatus({ kind: "error", message: "Couldn’t reach the server. Please try again." });
    }
  };

  const icsHref = useMemo(() => {
    if (!result || !f) return null;
    const ics = buildIcs({
      uid: `${f.id}_${result.start}`,
      start: result.start,
      end: result.end,
      title: `${site.shortName}: intro call with ${f.firstName}`,
      description: `${copy.intro}\n\n${result.meetLink ?? "Meet link to follow by email."}`,
      location: result.meetLink,
    });
    return `data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`;
  }, [result, f]);

  return (
    <div className="flex min-h-full flex-col">
      {/* Header */}
      <div className="flex items-start justify-between gap-6 border-b border-line p-6 pr-20 sm:p-8 sm:pr-24">
        <div>
          <p className="eyebrow">
            {copy.durationMinutes}-min call · {copy.medium} · Free
          </p>
          <h2 className="mt-3 font-display text-3xl font-medium tracking-[-0.02em] text-cream sm:text-4xl">
            {step === 4 ? "You’re booked" : "Let’s talk"}
          </h2>
        </div>
        {step < 4 && (
          <ol className="mt-1 hidden items-center gap-2 sm:flex" aria-label="Progress">
            {(["Founder", "Time", "Details"] as const).map((label, i) => {
              const n = (i + 1) as Step;
              return (
                <li key={label} className="flex items-center gap-2" aria-current={step === n ? "step" : undefined}>
                  <span
                    className={`flex size-7 items-center justify-center rounded-full font-mono text-xs ${
                      step === n ? "bg-foil text-ink" : step > n ? "border border-gold/60 text-gold-light" : "border border-line text-muted"
                    }`}
                  >
                    {step > n ? "✓" : n}
                  </span>
                  <span className={`text-sm ${step === n ? "text-cream" : "text-muted"}`}>{label}</span>
                  {i < 2 && <span className="mx-1 h-px w-5 bg-line" aria-hidden />}
                </li>
              );
            })}
          </ol>
        )}
      </div>

      <div className="flex-1 p-6 sm:p-8" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={step} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.3, ease }}>
            {/* Step 1: founder */}
            {step === 1 && (
              <div>
                <p className="max-w-xl leading-relaxed text-muted">{copy.intro}</p>
                <p className="mt-8 eyebrow">Who would you like to talk to?</p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {founders.map((x) => (
                    <button
                      key={x.id}
                      type="button"
                      onClick={() => {
                        setFounder(x.id);
                        setSlot(null);
                        setDay(null);
                        setStep(2);
                      }}
                      className="hairline group flex items-center gap-4 rounded-2xl bg-ink/50 p-5 text-left transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                    >
                      <span className="hairline flex size-14 shrink-0 items-center justify-center rounded-full bg-ink font-display text-xl font-semibold">
                        <span className="text-foil">{initials(x.name)}</span>
                      </span>
                      <span className="flex-1">
                        <span className="block font-display text-xl text-cream">{x.name}</span>
                        <span className="text-sm text-muted">{x.role}</span>
                      </span>
                      <span aria-hidden className="text-gold-light transition-transform group-hover:translate-x-1">→</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Step 2: day + time */}
            {step === 2 && f && (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button type="button" onClick={() => setStep(1)} className="text-sm text-muted hover:text-gold-light">
                    ← With <span className="text-cream">{f.name}</span> · change
                  </button>
                  {!sameTz && (
                    <div role="group" aria-label="Show times in" className="flex rounded-full border border-line p-1 text-xs">
                      {[
                        { label: `Your time (${tzShort(visitorTz)})`, ist: false },
                        { label: "Kolkata (IST)", ist: true },
                      ].map((o) => (
                        <button
                          key={o.label}
                          type="button"
                          aria-pressed={showIst === o.ist}
                          onClick={() => setShowIst(o.ist)}
                          className={`rounded-full px-3 py-1.5 transition-colors ${showIst === o.ist ? "bg-gold/20 text-gold-light" : "text-muted hover:text-cream"}`}
                        >
                          {o.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {status.kind === "error" && <ErrorNote status={status} onRetry={() => loadSlots(f.id)} />}

                {status.kind === "loading" && (
                  <div className="mt-8 grid grid-cols-7 gap-2" aria-label="Loading times">
                    {Array.from({ length: 21 }, (_, i) => (
                      <span key={i} className="h-14 animate-pulse rounded-xl bg-surface-2" />
                    ))}
                  </div>
                )}

                {slots && slots.length === 0 && (
                  <p className="mt-8 rounded-2xl border border-line p-6 text-muted">
                    No open times in the next few weeks. Email us at{" "}
                    <a className="text-gold-light underline" href={`mailto:${site.email}`}>
                      {site.email}
                    </a>{" "}
                    and we’ll find a time.
                  </p>
                )}

                {slots && slots.length > 0 && (
                  <div className="mt-6 grid gap-8 md:grid-cols-[1.1fr_1fr]">
                    <DayGrid days={byDay} active={activeDay} onPick={(d) => { setDay(d); setSlot(null); }} />
                    <div>
                      <p className="eyebrow">{activeDay ? longDate(byDay.get(activeDay)![0].start, tz) : ""}</p>
                      <ul className="mt-4 grid max-h-[320px] grid-cols-2 gap-2 overflow-y-auto pr-1">
                        {(activeDay ? byDay.get(activeDay)! : []).map((s) => {
                          const picked = slot?.start === s.start;
                          return (
                            <li key={s.start}>
                              <button
                                type="button"
                                aria-pressed={picked}
                                onClick={() => setSlot(s)}
                                className={`w-full rounded-xl border px-3 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-gold ${
                                  picked ? "border-gold bg-gold/15" : "border-line hover:border-gold/50"
                                }`}
                              >
                                <span className="block font-mono text-cream tabular-nums">{timeOf(s.start, tz)}</span>
                                {!sameTz && (
                                  <span className="mt-0.5 block font-mono text-[0.7rem] text-muted tabular-nums">
                                    {timeOf(s.start, tz === IST ? visitorTz : IST)} {tz === IST ? "yours" : "IST"}
                                  </span>
                                )}
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                      <FoilButton className="mt-6 w-full" disabled={!slot} onClick={() => setStep(3)}>
                        {slot ? `Continue with ${timeOf(slot.start, tz)}` : "Pick a time"}
                      </FoilButton>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Step 3: details */}
            {step === 3 && f && slot && (
              <form onSubmit={submit} noValidate>
                <button type="button" onClick={() => setStep(2)} className="text-sm text-muted hover:text-gold-light">
                  ← {f.firstName} · {longDate(slot.start, visitorTz)}, {timeOf(slot.start, visitorTz)}
                  {!sameTz && ` (${timeOf(slot.start, IST)} IST)`} · change
                </button>
                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <Field label="Your name" name="name" autoComplete="name" value={form.name} error={fieldErrors.name} onChange={edit("name")} required />
                  <Field label="Email" name="email" type="email" autoComplete="email" value={form.email} error={fieldErrors.email} onChange={edit("email")} required />
                  <Field label="Company (optional)" name="company" autoComplete="organization" value={form.company} onChange={edit("company")} className="sm:col-span-2" />
                  <Field
                    label="What would you like to talk about?"
                    name="message"
                    textarea
                    value={form.message}
                    error={fieldErrors.message}
                    onChange={edit("message")}
                    className="sm:col-span-2"
                    required
                  />
                  {/* Honeypot: hidden from people and screen readers */}
                  <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
                    <label>
                      Website
                      <input tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
                    </label>
                  </div>
                </div>
                {status.kind === "error" && <ErrorNote status={status} />}
                <FoilButton type="submit" size="lg" className="mt-6 w-full" disabled={status.kind === "loading"}>
                  {status.kind === "loading" ? "Booking…" : "Book the call"}
                </FoilButton>
                <p className="mt-3 text-center text-xs text-muted">We only use your details to arrange and prepare for this call.</p>
              </form>
            )}

            {/* Step 4: done */}
            {step === 4 && f && result && (
              <div className="text-center">
                <span className="bg-foil mx-auto flex size-16 items-center justify-center rounded-full text-2xl text-ink" aria-hidden>
                  ✓
                </span>
                <p className="mx-auto mt-6 max-w-md text-lg leading-relaxed text-cream">
                  {longDate(result.start, visitorTz)} at {timeOf(result.start, visitorTz)}
                  {!sameTz && <span className="text-muted"> ({timeOf(result.start, IST)} in Kolkata)</span>} with {f.name}.
                </p>
                <p className="mx-auto mt-3 max-w-md text-muted">
                  {result.emailed ? `We’ve sent the details to ${form.email}.` : `We’ll email ${form.email} to confirm.`}{" "}
                  {result.meetLink ? "" : "The Google Meet link follows by email before the call."}
                </p>
                <div className="mt-8 flex flex-wrap justify-center gap-3">
                  {icsHref && (
                    <a
                      href={icsHref}
                      download="eutopia-call.ics"
                      className="inline-flex h-12 items-center rounded-full border border-gold/60 px-6 text-gold-light hover:bg-gold/10"
                    >
                      Add to calendar
                    </a>
                  )}
                  {result.meetLink && (
                    <a href={result.meetLink} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center rounded-full border border-line px-6 text-cream hover:border-gold/50">
                      Meet link ↗
                    </a>
                  )}
                  {onClose && (
                    <button type="button" onClick={onClose} className="h-12 rounded-full px-6 text-muted hover:text-cream">
                      Close
                    </button>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

function DayGrid({ days, active, onPick }: { days: Map<string, Slot[]>; active: string | null; onPick: (d: string) => void }) {
  const keys = [...days.keys()];
  if (!keys.length) return null;
  // Calendar from the Monday of the first open day to the last open day
  const first = new Date(`${keys[0]}T00:00:00Z`);
  const last = new Date(`${keys[keys.length - 1]}T00:00:00Z`);
  const startOffset = (first.getUTCDay() + 6) % 7;
  const cells: string[] = [];
  for (let t = first.getTime() - startOffset * 86_400_000; t <= last.getTime(); t += 86_400_000) cells.push(new Date(t).toISOString().slice(0, 10));
  const month = (k: string) => new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${k}T00:00:00Z`));

  return (
    <div>
      <p className="eyebrow">{month(keys[0]) === month(keys[keys.length - 1]) ? month(keys[0]) : `${month(keys[0])} – ${month(keys[keys.length - 1])}`}</p>
      <div className="mt-4 grid grid-cols-7 gap-1.5 text-center">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
          <span key={d} className="pb-1 font-mono text-[0.65rem] tracking-wider text-muted uppercase">
            {d}
          </span>
        ))}
        {cells.map((k) => {
          const open = days.has(k);
          const picked = k === active;
          const date = +k.slice(8, 10);
          return (
            <button
              key={k}
              type="button"
              disabled={!open}
              onClick={() => onPick(k)}
              aria-pressed={picked}
              aria-label={`${new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${k}T00:00:00Z`))}${open ? `, ${days.get(k)!.length} times` : ", unavailable"}`}
              className={`relative flex h-12 items-center justify-center rounded-xl font-mono text-sm tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-gold ${
                picked ? "bg-foil text-ink" : open ? "border border-line text-cream hover:border-gold/60" : "text-muted/40"
              }`}
            >
              {date}
              {open && !picked && <span className="absolute bottom-1.5 size-1 rounded-full bg-gold" aria-hidden />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function Field({
  idPrefix = "bk",
  label,
  name,
  value,
  onChange,
  error,
  textarea,
  className = "",
  ...rest
}: {
  /** Change it when another form can be on the same page. */
  idPrefix?: string;
  label: string;
  name: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  textarea?: boolean;
  className?: string;
  type?: string;
  autoComplete?: string;
  placeholder?: string;
  required?: boolean;
}) {
  const id = `${idPrefix}-${name}`;
  const cls = `mt-2 w-full rounded-xl border bg-ink/60 px-4 py-3 text-cream placeholder:text-muted/60 outline-none transition-colors focus:border-gold/70 ${
    error ? "border-red-400/70" : "border-line"
  }`;
  return (
    <div className={className}>
      <label htmlFor={id} className="text-sm text-cream/90">
        {label}
      </label>
      {textarea ? (
        <textarea id={id} name={name} rows={4} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={!!error} aria-describedby={error ? `${id}-err` : undefined} className={cls} {...rest} />
      ) : (
        <input id={id} name={name} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={!!error} aria-describedby={error ? `${id}-err` : undefined} className={cls} {...rest} />
      )}
      {error && (
        <p id={`${id}-err`} className="mt-1.5 text-sm text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}

function ErrorNote({ status, onRetry }: { status: Extract<Status, { kind: "error" }>; onRetry?: () => void }) {
  return (
    <div role="alert" className="mt-6 rounded-2xl border border-gold/30 bg-gold/5 p-5 text-sm leading-relaxed text-cream">
      {status.unavailable ? (
        <>
          Online booking isn’t available right now. Email us at{" "}
          <a className="text-gold-light underline" href={`mailto:${site.email}?subject=${encodeURIComponent("Let's talk")}`}>
            {site.email}
          </a>{" "}
          and we’ll set up a call.
        </>
      ) : (
        <>
          {status.message}
          {onRetry && (
            <button type="button" onClick={onRetry} className="ml-2 text-gold-light underline">
              Try again
            </button>
          )}
        </>
      )}
    </div>
  );
}
