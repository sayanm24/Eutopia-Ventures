"use client";

import { useEffect, useState } from "react";
import { adminFetch, istTime } from "@/components/admin/api";
import { Notice, PageTitle } from "@/components/admin/AdminShell";
import type { SiteSettings } from "@/lib/types";

export default function SettingsPage() {
  const [s, setS] = useState<SiteSettings | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [ok, setOk] = useState<string | null>(null);

  useEffect(() => {
    adminFetch<{ settings: SiteSettings }>("/api/admin/settings").then((r) => {
      if (!r.ok) return setError(r.error);
      setS(r.data.settings);
      setMessage(r.data.settings.maintenanceMessage ?? "");
    });
  }, []);

  const save = async (maintenance: boolean) => {
    if (maintenance && !window.confirm("Turn maintenance mode ON? Visitors will see the maintenance page instead of the site (within about 30 seconds).")) return;
    setBusy(true);
    setOk(null);
    const r = await adminFetch<{ settings: SiteSettings }>("/api/admin/settings", { method: "PUT", body: JSON.stringify({ maintenance, maintenanceMessage: message }) });
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setS(r.data.settings);
    setError(null);
    setOk(maintenance ? "Maintenance mode is ON. Visitors see the maintenance page within about 30 seconds." : "Maintenance mode is OFF. The site is back online within about 30 seconds.");
    window.dispatchEvent(new Event("eu:settings-changed"));
  };

  return (
    <>
      <PageTitle title="Settings" />
      <div className="grid max-w-2xl gap-6">
        {error && <Notice tone="error">{error}</Notice>}
        {ok && <Notice tone="ok">{ok}</Notice>}
        {!s && !error && <p className="text-muted">Loading…</p>}
        {s && (
          <section className="hairline rounded-2xl bg-surface p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-6">
              <div>
                <h2 className="font-display text-2xl text-cream">Maintenance mode</h2>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
                  Shows visitors a maintenance page and pauses new bookings. You (signed in as admin) still see the full site, and /admin always works.
                </p>
              </div>
              <span className={`rounded-full px-3 py-1 font-mono text-xs tracking-widest ${s.maintenance ? "bg-foil text-ink" : "border border-line text-muted"}`}>
                {s.maintenance ? "ON" : "OFF"}
              </span>
            </div>
            <label className="mt-6 block text-sm text-cream/90" htmlFor="mm">
              Message for visitors (optional)
            </label>
            <textarea
              id="mm"
              rows={3}
              maxLength={280}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="We're making a few changes. Back soon."
              className="mt-2 w-full rounded-xl border border-line bg-ink/60 px-4 py-3 text-cream outline-none focus:border-gold/70"
            />
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {s.maintenance ? (
                <>
                  <button type="button" disabled={busy} onClick={() => save(false)} className="bg-foil rounded-full px-6 py-2.5 text-sm font-semibold text-ink disabled:opacity-50">
                    Turn off: site back online
                  </button>
                  <button type="button" disabled={busy} onClick={() => save(true)} className="rounded-full border border-line px-5 py-2.5 text-sm text-cream disabled:opacity-50">
                    Update message
                  </button>
                </>
              ) : (
                <button type="button" disabled={busy} onClick={() => save(true)} className="rounded-full border border-gold/60 px-6 py-2.5 text-sm text-gold-light hover:bg-gold/10 disabled:opacity-50">
                  Turn on maintenance mode
                </button>
              )}
              <a href="/maintenance" target="_blank" className="text-sm text-muted hover:text-cream">
                Preview page ↗
              </a>
            </div>
            {s.updatedAt && (
              <p className="mt-6 text-xs text-muted">
                Last changed {istTime(s.updatedAt)} IST{s.updatedBy ? ` by ${s.updatedBy}` : ""}
              </p>
            )}
          </section>
        )}
      </div>
    </>
  );
}
