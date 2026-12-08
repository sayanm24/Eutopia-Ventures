"use client";

import { useEffect, useState } from "react";
import { adminFetch, istTime } from "@/components/admin/api";
import { Notice, PageTitle } from "@/components/admin/AdminShell";
import { works as defaultWorks, type ItemKey, type PageKey, type SectionKey } from "@/content/site";
import { ITEM_LABELS, PAGE_LABELS, SECTION_LABELS, defaultVisibility, type Visibility, type VisibilityRecord } from "@/lib/visibility-schema";

type Group = "home" | "studio" | "experiences";
const GROUPS: { id: Group; title: string; page?: PageKey; note: string }[] = [
  { id: "home", title: "Home (/)", note: "The home page can never be hidden." },
  { id: "studio", title: "Studio (/studio)", page: "studio", note: "Hiding the page also removes its links and the home card." },
  { id: "experiences", title: "Experiences (/experiences)", page: "experiences", note: "Hiding the page also removes its links and the home card." },
];

function Switch({ on, onChange, label, hint }: { on: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-line px-4 py-3 text-sm text-cream/90">
      <span>
        {label}
        {hint && <span className="ml-2 text-xs text-muted">{hint}</span>}
      </span>
      <span className="flex items-center gap-3">
        <span className={`font-mono text-xs tracking-widest ${on ? "text-gold-light" : "text-muted"}`}>{on ? "ON" : "OFF"}</span>
        <input type="checkbox" role="switch" checked={on} onChange={(e) => onChange(e.target.checked)} className="size-5 accent-[#d4af37]" />
      </span>
    </label>
  );
}

export default function VisibilityPage() {
  const [rec, setRec] = useState<VisibilityRecord | null>(null);
  const [v, setV] = useState<Visibility | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    adminFetch<VisibilityRecord>("/api/admin/visibility").then((r) => {
      if (!r.ok) return setError(r.error);
      setRec(r.data);
      setV(r.data);
    });
  }, []);

  const save = async (next: Visibility) => {
    setBusy(true);
    setOk(false);
    const r = await adminFetch<VisibilityRecord>("/api/admin/visibility", { method: "PUT", body: JSON.stringify({ visibility: next }) });
    setBusy(false);
    if (!r.ok) {
      setError(r.error);
      setFields(r.fields ?? {});
      return;
    }
    setError(null);
    setFields({});
    setRec(r.data);
    setV(r.data);
    setOk(true);
  };

  const edit = (fn: (d: Visibility) => void) => {
    setOk(false);
    setV((cur) => {
      if (!cur) return cur;
      const d = structuredClone(cur);
      fn(d);
      return d;
    });
  };

  const dirty = !!v && !!rec && JSON.stringify([v.pages, v.sections, v.works, v.items]) !== JSON.stringify([rec.pages, rec.sections, rec.works, rec.items]);
  const sectionKeys = Object.keys(SECTION_LABELS) as SectionKey[];

  return (
    <>
      <PageTitle title="Visibility" />
      <div className="grid max-w-3xl gap-6">
        <p className="text-sm leading-relaxed text-muted">
          Turn pages, sections, works and small items on or off for visitors. While signed in you still see everything on the public URLs, with hidden parts tagged. Changes go live within moments of saving.
        </p>
        {error && <Notice tone="error">{error}</Notice>}
        {ok && <Notice tone="ok">Saved.</Notice>}
        {Object.keys(fields).length > 0 && <Notice tone="error">{Object.entries(fields).map(([k, m]) => `${k}: ${m}`).join(" · ")}</Notice>}
        {!v && !error && <p className="text-muted">Loading…</p>}
        {v && (
          <>
            {GROUPS.map((g) => (
              <section key={g.id} className="hairline rounded-2xl bg-surface p-6 sm:p-8">
                <h2 className="font-display text-2xl text-cream">{g.title}</h2>
                <p className="mt-1 text-sm text-muted">{g.note}</p>
                <div className="mt-5 grid gap-2">
                  {g.page && <Switch on={v.pages[g.page]} onChange={(b) => edit((d) => (d.pages[g.page!] = b))} label={PAGE_LABELS[g.page]} />}
                  {sectionKeys
                    .filter((k) => k.startsWith(`${g.id}.`))
                    .map((k) => (
                      <Switch key={k} on={v.sections[k]} onChange={(b) => edit((d) => (d.sections[k] = b))} label={SECTION_LABELS[k]} />
                    ))}
                </div>
              </section>
            ))}

            <section className="hairline rounded-2xl bg-surface p-6 sm:p-8">
              <h2 className="font-display text-2xl text-cream">Works</h2>
              <p className="mt-1 text-sm text-muted">Hidden works disappear from the works list and the hero timeline.</p>
              <div className="mt-5 grid gap-2">
                {Object.keys(v.works).map((id) => (
                  <Switch key={id} on={v.works[id]} onChange={(b) => edit((d) => (d.works[id] = b))} label={defaultWorks.find((w) => w.id === id)?.name ?? id} hint={id} />
                ))}
              </div>
            </section>

            <section className="hairline rounded-2xl bg-surface p-6 sm:p-8">
              <h2 className="font-display text-2xl text-cream">Items</h2>
              <div className="mt-5 grid gap-2">
                {(Object.keys(v.items) as ItemKey[]).map((k) => (
                  <Switch key={k} on={v.items[k]} onChange={(b) => edit((d) => (d.items[k] = b))} label={ITEM_LABELS[k]} hint="shown in the header and contact" />
                ))}
              </div>
            </section>

            <div className="flex flex-wrap items-center gap-3">
              <button type="button" disabled={busy || !dirty} onClick={() => save(v)} className="bg-foil rounded-full px-6 py-2.5 text-sm font-semibold text-ink disabled:opacity-50">
                {busy ? "Saving…" : "Save changes"}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => window.confirm("Reset every switch to its default?") && save(defaultVisibility())}
                className="rounded-full border border-line px-5 py-2.5 text-sm text-cream disabled:opacity-50"
              >
                Reset to defaults
              </button>
              {dirty && <span className="text-xs text-muted">Unsaved changes</span>}
            </div>
            {rec?.updatedAt && (
              <p className="text-xs text-muted">
                Last changed {istTime(rec.updatedAt)} IST{rec.updatedBy ? ` by ${rec.updatedBy}` : ""}
              </p>
            )}
          </>
        )}
      </div>
    </>
  );
}
