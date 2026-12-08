"use client";

import { useEffect, useMemo, useState } from "react";
import { adminFetch } from "@/components/admin/api";
import { Notice, PageTitle } from "@/components/admin/AdminShell";
import { founders, type FounderId } from "@/content/site";
import { computeSlots, istDateKey, isValidRange } from "@/lib/slots";
import type { Availability, TimeRange, WeeklyHours } from "@/lib/types";

const DAYS: { key: keyof WeeklyHours; label: string }[] = [
  { key: "1", label: "Monday" },
  { key: "2", label: "Tuesday" },
  { key: "3", label: "Wednesday" },
  { key: "4", label: "Thursday" },
  { key: "5", label: "Friday" },
  { key: "6", label: "Saturday" },
  { key: "0", label: "Sunday" },
];

const input = "rounded-xl border border-line bg-ink/60 px-3 py-2 text-sm text-cream outline-none focus:border-gold/70";

export default function AvailabilityPage() {
  const [av, setAv] = useState<Availability | null>(null);
  const [who, setWho] = useState<FounderId>(founders[0].id);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [newDate, setNewDate] = useState("");
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setNow(new Date()), 0);
    adminFetch<{ availability: Availability }>("/api/admin/availability").then((r) => (r.ok ? setAv(r.data.availability) : setError(r.error)));
    return () => clearTimeout(t);
  }, []);

  const fa = av?.founders[who];
  const preview = useMemo(() => (av && now ? computeSlots(av, who, now).length : 0), [av, who, now]);

  const update = (fn: (draft: Availability) => void) => {
    setAv((prev) => {
      if (!prev) return prev;
      const next = structuredClone(prev);
      fn(next);
      return next;
    });
    setSaved(null);
  };
  const setRanges = (day: keyof WeeklyHours, ranges: TimeRange[]) => update((d) => void (d.founders[who].weekly[day] = ranges));

  const save = async () => {
    if (!av) return;
    setSaving(true);
    const r = await adminFetch<{ availability: Availability }>("/api/admin/availability", { method: "PUT", body: JSON.stringify({ availability: av }) });
    setSaving(false);
    if (r.ok) {
      setAv(r.data.availability);
      setSaved("Saved. New hours apply to the booking calendar straight away.");
      setError(null);
    } else setError(r.error);
  };

  // Both founders are saved together, so check every founder, not just the visible tab.
  const invalid = av ? Object.values(av.founders).some((f) => Object.values(f.weekly).some((rs) => rs.some((r) => !isValidRange(r)))) : false;

  return (
    <>
      <PageTitle title="Availability">
        <button type="button" onClick={save} disabled={!av || saving || invalid} className="bg-foil rounded-full px-6 py-2.5 text-sm font-semibold text-ink disabled:opacity-50">
          {saving ? "Saving…" : "Save changes"}
        </button>
      </PageTitle>

      <div className="grid gap-4">
        {error && <Notice tone="error">{error}</Notice>}
        {saved && <Notice tone="ok">{saved}</Notice>}
        {invalid && <Notice tone="error">Some ranges end before they start (check both founders). Fix them to save.</Notice>}
        {!av && !error && <p className="text-muted">Loading…</p>}
      </div>

      {av && fa && (
        <div className="mt-2 grid gap-6 lg:grid-cols-[1fr_340px]">
          <section className="hairline rounded-2xl bg-surface p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div role="tablist" aria-label="Founder" className="flex min-w-0 flex-wrap gap-2">
                {founders.map((f) => (
                  <button
                    key={f.id}
                    role="tab"
                    aria-selected={who === f.id}
                    onClick={() => setWho(f.id)}
                    className={`rounded-full px-4 py-2 text-sm ${who === f.id ? "bg-foil text-ink" : "border border-line text-cream/80"}`}
                  >
                    {f.name}
                  </button>
                ))}
              </div>
              <p className="text-sm text-muted">
                Times are <span className="text-cream">IST</span> · {preview} open slots in the next {av.horizonDays} days
              </p>
            </div>

            <ul className="mt-6 divide-y divide-line">
              {DAYS.map(({ key, label }) => {
                const ranges = fa.weekly[key];
                return (
                  <li key={key} className="grid gap-3 py-4 sm:grid-cols-[130px_1fr]">
                    <span className={`pt-2 text-sm ${ranges.length ? "text-cream" : "text-muted"}`}>{label}</span>
                    <div className="grid gap-2">
                      {ranges.length === 0 && <span className="pt-2 text-sm text-muted">Unavailable</span>}
                      {ranges.map((r, i) => (
                        <div key={i} className="flex flex-wrap items-center gap-2">
                          <input
                            type="time"
                            step={900}
                            aria-label={`${label} range ${i + 1} start`}
                            value={r.start}
                            onChange={(e) => setRanges(key, ranges.map((x, j) => (j === i ? { ...x, start: e.target.value } : x)))}
                            className={input}
                          />
                          <span className="text-muted">–</span>
                          <input
                            type="time"
                            step={900}
                            aria-label={`${label} range ${i + 1} end`}
                            value={r.end}
                            onChange={(e) => setRanges(key, ranges.map((x, j) => (j === i ? { ...x, end: e.target.value } : x)))}
                            className={`${input} ${isValidRange(r) ? "" : "!border-red-400/70"}`}
                          />
                          <button
                            type="button"
                            onClick={() => setRanges(key, ranges.filter((_, j) => j !== i))}
                            aria-label={`Remove ${label} range ${i + 1}`}
                            className="rounded-full px-3 py-2 text-sm text-muted hover:text-red-200"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          const last = ranges[ranges.length - 1];
                          setRanges(key, [...ranges, last ? { start: last.end, end: last.end < "23:00" ? `${String(+last.end.slice(0, 2) + 1).padStart(2, "0")}${last.end.slice(2)}` : "23:59" } : { start: "11:00", end: "13:00" }]);
                        }}
                        className="w-fit text-sm text-gold-light hover:underline"
                      >
                        + Add hours
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          <div className="grid content-start gap-6">
            <section className="hairline rounded-2xl bg-surface p-5 sm:p-6">
              <h2 className="font-display text-xl text-cream">Days off</h2>
              <p className="mt-1 text-sm text-muted">No bookings with {founders.find((f) => f.id === who)!.firstName} on these dates.</p>
              <div className="mt-4 flex gap-2">
                <input type="date" aria-label="Date to block" min={now ? istDateKey(now) : undefined} value={newDate} onChange={(e) => setNewDate(e.target.value)} className={`${input} flex-1`} />
                <button
                  type="button"
                  disabled={!newDate}
                  onClick={() => {
                    update((d) => {
                      const list = d.founders[who].blockedDates;
                      if (!list.includes(newDate)) list.push(newDate);
                      list.sort();
                    });
                    setNewDate("");
                  }}
                  className="rounded-xl border border-line px-4 text-sm text-cream disabled:opacity-40"
                >
                  Block
                </button>
              </div>
              <ul className="mt-4 grid gap-2">
                {fa.blockedDates.length === 0 && <li className="text-sm text-muted">None</li>}
                {fa.blockedDates.map((d) => (
                  <li key={d} className="flex items-center justify-between rounded-xl border border-line px-3 py-2 text-sm">
                    <span className="font-mono text-cream">{new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`))}</span>
                    <button type="button" onClick={() => update((x) => void (x.founders[who].blockedDates = x.founders[who].blockedDates.filter((y) => y !== d)))} className="text-muted hover:text-red-200">
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            <section className="hairline rounded-2xl bg-surface p-5 sm:p-6">
              <h2 className="font-display text-xl text-cream">Google Meet link</h2>
              <p className="mt-1 text-sm text-muted">Sent with every booking for {founders.find((f) => f.id === who)!.firstName} until the Calendar integration makes one per call.</p>
              <input
                type="url"
                aria-label="Google Meet link"
                placeholder="https://meet.google.com/abc-defg-hij"
                value={fa.meetLink ?? ""}
                onChange={(e) => update((d) => void (d.founders[who].meetLink = e.target.value.trim() || null))}
                className={`${input} mt-4 w-full`}
              />
              {fa.meetLink && !/^https:\/\/meet\.google\.com\//.test(fa.meetLink) && <p className="mt-2 text-sm text-red-300">Must start with https://meet.google.com/ (other links are dropped on save).</p>}
            </section>

            <section className="hairline rounded-2xl bg-surface p-5 sm:p-6">
              <h2 className="font-display text-xl text-cream">Rules (both founders)</h2>
              <div className="mt-4 grid gap-3 text-sm">
                {(
                  [
                    ["slotMinutes", "Call length (minutes)", 15, 120],
                    ["minNoticeHours", "Minimum notice (hours)", 0, 336],
                    ["horizonDays", "Bookable days ahead", 1, 90],
                  ] as const
                ).map(([k, label, min, max]) => (
                  <label key={k} className="flex items-center justify-between gap-3">
                    <span className="text-cream/90">{label}</span>
                    <input
                      type="number"
                      min={min}
                      max={max}
                      value={av[k]}
                      onChange={(e) => {
                        // Don't clamp while typing (clearing the box would snap it to the minimum); clamp on blur.
                        const n = e.target.valueAsNumber;
                        if (Number.isFinite(n)) update((d) => void (d[k] = Math.round(n)));
                      }}
                      onBlur={() => update((d) => void (d[k] = Math.min(max, Math.max(min, d[k]))))}
                      className={`${input} w-24 text-right`}
                    />
                  </label>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}
    </>
  );
}
