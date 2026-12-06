"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { adminFetch, istTime } from "@/components/admin/api";
import { Notice, PageTitle } from "@/components/admin/AdminShell";
import { founders, type FounderId } from "@/content/site";
import type { Booking } from "@/lib/types";

type View = "upcoming" | "past" | "cancelled";

export default function BookingsPage() {
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [view, setView] = useState<View>("upcoming");
  const [who, setWho] = useState<FounderId | "all">("all");
  const [now, setNow] = useState(0);

  const load = useCallback(async () => {
    const r = await adminFetch<{ bookings: Booking[] }>("/api/admin/bookings");
    setNow(Date.now());
    if (r.ok) {
      setBookings(r.data.bookings);
      setError(null);
    } else setError(r.error);
  }, []);

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, [load]);

  const shown = useMemo(() => {
    const list = (bookings ?? []).filter((b) => who === "all" || b.founder === who);
    if (view === "cancelled") return list.filter((b) => b.status === "cancelled").reverse();
    const confirmed = list.filter((b) => b.status === "confirmed");
    return view === "upcoming" ? confirmed.filter((b) => Date.parse(b.end) >= now) : confirmed.filter((b) => Date.parse(b.end) < now).reverse();
  }, [bookings, view, who, now]);

  const cancel = async (b: Booking) => {
    const notify = window.confirm(`Cancel the call with ${b.name} on ${istTime(b.start)} IST?\n\nOK = cancel and email them · Cancel = keep the booking`);
    if (!notify) return;
    const r = await adminFetch<{ emailed: boolean }>(`/api/admin/bookings/${encodeURIComponent(b.id)}/cancel`, { method: "POST", body: JSON.stringify({ notify: true }) });
    if (!r.ok) return setError(r.error);
    setFlash(r.data.emailed ? `Cancelled. ${b.name} has been emailed.` : `Cancelled. Email isn't set up, so let ${b.name} know yourself (${b.email}).`);
    load();
  };

  const count = (v: View) =>
    (bookings ?? []).filter(
      (b) =>
        (who === "all" || b.founder === who) &&
        (v === "cancelled" ? b.status === "cancelled" : b.status === "confirmed" && (v === "upcoming" ? Date.parse(b.end) >= now : Date.parse(b.end) < now)),
    ).length;

  return (
    <>
      <PageTitle title="Bookings">
        <button type="button" onClick={load} className="rounded-full border border-line px-4 py-2 text-sm text-cream hover:border-gold/60">
          Refresh
        </button>
      </PageTitle>

      <div className="mb-6 flex flex-wrap items-center gap-2">
        {(["upcoming", "past", "cancelled"] as View[]).map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={view === v}
            onClick={() => setView(v)}
            className={`rounded-full px-4 py-2 text-sm capitalize ${view === v ? "bg-foil text-ink" : "border border-line text-cream/80 hover:border-gold/50"}`}
          >
            {v} <span className="opacity-70">{bookings ? count(v) : ""}</span>
          </button>
        ))}
        <select
          aria-label="Founder"
          value={who}
          onChange={(e) => setWho(e.target.value as FounderId | "all")}
          className="ml-auto rounded-full border border-line bg-surface px-4 py-2 text-sm text-cream"
        >
          <option value="all">Both founders</option>
          {founders.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-4">
        {flash && <Notice tone="ok">{flash}</Notice>}
        {error && (
          <Notice tone="error">
            {error} {error.includes("database") && "Create the Firestore database (asia-south1) in the Firebase console, then reload."}
          </Notice>
        )}
        {!bookings && !error && <p className="text-muted">Loading…</p>}
        {bookings && shown.length === 0 && <Notice>No {view} bookings.</Notice>}

        {shown.map((b) => {
          const f = founders.find((x) => x.id === b.founder);
          return (
            <article key={b.id} className="hairline grid gap-4 rounded-2xl bg-surface p-5 sm:grid-cols-[220px_1fr_auto] sm:p-6">
              <div>
                <p className="font-mono text-lg text-gold-light tabular-nums">{istTime(b.start)}</p>
                <p className="text-xs text-muted">IST · their time {istTime(b.start, { timeZone: b.timeZone, weekday: undefined, day: undefined, month: undefined })} ({b.timeZone})</p>
                <p className="mt-2 text-sm text-cream/80">with {f?.firstName}</p>
              </div>
              <div className="min-w-0">
                <p className="font-display text-xl text-cream">
                  {b.name}
                  {b.company && <span className="text-muted"> · {b.company}</span>}
                </p>
                <a href={`mailto:${b.email}`} className="text-sm text-gold-light underline-offset-4 hover:underline">
                  {b.email}
                </a>
                <p className="mt-3 text-sm leading-relaxed whitespace-pre-wrap text-cream/85">{b.message}</p>
                {b.status === "cancelled" && b.cancelledAt && <p className="mt-2 text-xs text-muted">Cancelled {istTime(b.cancelledAt)} IST</p>}
              </div>
              <div className="flex items-start gap-2 sm:flex-col sm:items-end">
                {b.meetLink && b.status === "confirmed" && (
                  <a href={b.meetLink} target="_blank" rel="noopener noreferrer" className="rounded-full border border-line px-4 py-2 text-sm text-cream hover:border-gold/60">
                    Meet ↗
                  </a>
                )}
                {b.status === "confirmed" && Date.parse(b.end) >= now && (
                  <button type="button" onClick={() => cancel(b)} className="rounded-full border border-red-400/40 px-4 py-2 text-sm text-red-200 hover:bg-red-400/10">
                    Cancel
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
