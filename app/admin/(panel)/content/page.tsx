"use client";

import { useEffect, useMemo, useState } from "react";
import { adminFetch, istTime } from "@/components/admin/api";
import { Notice, PageTitle } from "@/components/admin/AdminShell";
import { founders as founderList, statusLabel, works as workList, type FounderId, type WorkStatus } from "@/content/site";
import { LIMITS, type EditableContent, type Social } from "@/lib/content-schema";

interface Record_ {
  content: EditableContent;
  updatedAt: string | null;
  updatedBy: string | null;
}

/** Same as EditableContent, but tags and year stay raw text while typing. */
type Draft = Omit<EditableContent, "works"> & {
  works: Record<string, Omit<EditableContent["works"][string], "tags" | "year" | "url"> & { tags: string; year: string; url: string }>;
};

const toDraft = (c: EditableContent): Draft => ({
  ...structuredClone(c),
  works: Object.fromEntries(Object.entries(c.works).map(([id, w]) => [id, { ...w, tags: w.tags.join(", "), year: w.year?.toString() ?? "", url: w.url ?? "" }])),
});

const toPayload = (d: Draft): EditableContent => ({
  ...d,
  works: Object.fromEntries(
    Object.entries(d.works).map(([id, w]) => [
      id,
      { ...w, tags: w.tags.split(",").map((t) => t.trim()).filter(Boolean), year: w.year.trim() ? Number(w.year) : null, url: w.url.trim() || null },
    ]),
  ),
});

const input = "mt-1.5 w-full rounded-xl border border-line bg-ink/60 px-3.5 py-2.5 text-sm text-cream outline-none focus:border-gold/70 aria-[invalid=true]:border-red-400/70";

function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm text-cream/90">
      {label}
      {children}
      {error ? <span className="mt-1 block text-xs text-red-300">{error}</span> : hint ? <span className="mt-1 block text-xs text-muted">{hint}</span> : null}
    </label>
  );
}

function Card({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="hairline rounded-2xl bg-surface p-5 sm:p-6">
      <h2 className="font-display text-xl text-cream">{title}</h2>
      {note && <p className="mt-1 text-sm text-muted">{note}</p>}
      <div className="mt-5 grid gap-4">{children}</div>
    </section>
  );
}

/** Single required text field bound to an error path (input, or textarea when `multiline`). */
function TextField({ label, path, max, value, error, onChange, multiline = false }: { label: string; path: string; max: number; value: string; error: (path: string) => string | undefined; onChange: (v: string) => void; multiline?: boolean }) {
  const err = error(path);
  return (
    <Field label={label} error={err}>
      {multiline ? (
        <textarea rows={3} className={input} aria-invalid={!!err} maxLength={max} value={value} onChange={(ev) => onChange(ev.target.value)} />
      ) : (
        <input className={input} aria-invalid={!!err} maxLength={max} value={value} onChange={(ev) => onChange(ev.target.value)} />
      )}
    </Field>
  );
}

const EXP_BLOCKS = [
  { key: "screenings", label: "Screenings" },
  { key: "meetups", label: "Meetups" },
  { key: "merch", label: "Merch" },
] as const;

const small = "rounded-full border border-line px-3 py-1 text-xs text-muted hover:border-gold/50 hover:text-cream disabled:opacity-40";

export default function ContentPage() {
  const [rec, setRec] = useState<Record_ | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = (r: Record_) => {
    setRec(r);
    setDraft(toDraft(r.content));
    setErrors({});
  };

  useEffect(() => {
    adminFetch<Record_>("/api/admin/content").then((r) => (r.ok ? load(r.data) : setError(r.error)));
  }, []);

  const dirty = useMemo(() => !!rec && !!draft && JSON.stringify(toPayload(draft)) !== JSON.stringify(rec.content), [rec, draft]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  /** Immutable update helper: edit((d) => { d.hero.headline = "…" }). */
  const edit = (fn: (d: Draft) => void) => {
    setSaved(false);
    setDraft((d) => {
      if (!d) return d;
      const next = structuredClone(d);
      fn(next);
      return next;
    });
  };

  const save = async () => {
    if (!draft) return;
    setBusy(true);
    const r = await adminFetch<Record_>("/api/admin/content", { method: "PUT", body: JSON.stringify({ content: toPayload(draft) }) });
    setBusy(false);
    if (!r.ok) {
      setErrors(r.fields ?? {});
      setError(r.fields ? "Some fields need fixing (marked in red below)." : r.error);
      return;
    }
    load(r.data);
    setError(null);
    setSaved(true);
  };

  const reset = async () => {
    if (!window.confirm("Throw away ALL saved edits and go back to the original text from content/site.ts? This can't be undone.")) return;
    setBusy(true);
    const r = await adminFetch<Record_>("/api/admin/content", { method: "DELETE" });
    setBusy(false);
    if (!r.ok) return setError(r.error);
    load(r.data);
    setError(null);
    setSaved(true);
  };

  const e = (path: string) => errors[path];

  return (
    <>
      <PageTitle title="Content" />
      <div className="grid gap-6 pb-28">
        <Notice>
          Edit the text on the public site. Saved changes go live on the next page load. Empty fields and text starting with{" "}
          <span className="font-mono text-gold">TODO</span> stay hidden on the site. Process plans, Why us and Ask-AI are still edited in{" "}
          <code className="font-mono text-gold-light">content/site.ts</code>.
        </Notice>
        {error && <Notice tone="error">{error}</Notice>}
        {!draft && !error && <p className="text-muted">Loading…</p>}

        {draft && (
          <>
            <div className="grid gap-6 lg:grid-cols-2">
              <Card title="Hero">
                <Field label="Small line above the headline" error={e("hero.eyebrow")}>
                  <input className={input} aria-invalid={!!e("hero.eyebrow")} maxLength={LIMITS.short} value={draft.hero.eyebrow} onChange={(ev) => edit((d) => void (d.hero.eyebrow = ev.target.value))} />
                </Field>
                <Field label="Headline" error={e("hero.headline")}>
                  <input className={input} aria-invalid={!!e("hero.headline")} maxLength={LIMITS.short} value={draft.hero.headline} onChange={(ev) => edit((d) => void (d.hero.headline = ev.target.value))} />
                </Field>
                <Field label="Subtitle" error={e("hero.subtitle")}>
                  <textarea rows={3} className={input} aria-invalid={!!e("hero.subtitle")} maxLength={LIMITS.medium} value={draft.hero.subtitle} onChange={(ev) => edit((d) => void (d.hero.subtitle = ev.target.value))} />
                </Field>
              </Card>

              <Card title="Studio">
                <Field label="Status pill" error={e("status")} hint="Shown in the top bar and the contact section, e.g. “Open for projects”.">
                  <input className={input} aria-invalid={!!e("status")} maxLength={40} value={draft.status} onChange={(ev) => edit((d) => void (d.status = ev.target.value))} />
                </Field>
                <Field label="Call-to-action headline" error={e("cta.headline")} hint="The big line at the bottom of the page.">
                  <input className={input} aria-invalid={!!e("cta.headline")} maxLength={LIMITS.short} value={draft.cta.headline} onChange={(ev) => edit((d) => void (d.cta.headline = ev.target.value))} />
                </Field>
                <div className="text-sm text-cream/90">
                  Services
                  {e("services") && <span className="mt-1 block text-xs text-red-300">{e("services")}</span>}
                  <div className="mt-1.5 grid gap-2">
                    {draft.services.map((s, i) => (
                      <div key={i} className="flex gap-2">
                        <input aria-label={`Service ${i + 1}`} className={`${input} mt-0`} maxLength={60} value={s} onChange={(ev) => edit((d) => void (d.services[i] = ev.target.value))} />
                        <button type="button" className={small} onClick={() => edit((d) => void d.services.splice(i, 1))} aria-label={`Remove service ${i + 1}`}>
                          ✕
                        </button>
                      </div>
                    ))}
                    <button type="button" className={`${small} justify-self-start`} disabled={draft.services.length >= LIMITS.list} onClick={() => edit((d) => void d.services.push(""))}>
                      + Add service
                    </button>
                  </div>
                </div>
              </Card>
            </div>

            <Card title="Works" note="Cards in “Selected works”. The colours and artwork stay as they are.">
              <div className="grid gap-5 md:grid-cols-2">
                {workList.map(({ id }) => {
                  const w = draft.works[id];
                  const p = `works.${id}`;
                  return (
                    <div key={id} className="grid gap-4 rounded-xl border border-line p-4">
                      <Field label="Name" error={e(`${p}.name`)}>
                        <input className={input} aria-invalid={!!e(`${p}.name`)} maxLength={60} value={w.name} onChange={(ev) => edit((d) => void (d.works[id].name = ev.target.value))} />
                      </Field>
                      <Field label="One-liner" error={e(`${p}.oneLiner`)}>
                        <textarea rows={2} className={input} aria-invalid={!!e(`${p}.oneLiner`)} maxLength={LIMITS.medium} value={w.oneLiner} onChange={(ev) => edit((d) => void (d.works[id].oneLiner = ev.target.value))} />
                      </Field>
                      <Field label="Tags" error={e(`${p}.tags`)} hint="Separate with commas.">
                        <input className={input} value={w.tags} onChange={(ev) => edit((d) => void (d.works[id].tags = ev.target.value))} />
                      </Field>
                      <div className="grid grid-cols-2 gap-3">
                        <Field label="Status">
                          <select className={input} value={w.status} onChange={(ev) => edit((d) => void (d.works[id].status = ev.target.value as WorkStatus))}>
                            {(Object.keys(statusLabel) as WorkStatus[]).map((s) => (
                              <option key={s} value={s}>
                                {statusLabel[s]}
                              </option>
                            ))}
                          </select>
                        </Field>
                        <Field label="Year" error={e(`${p}.year`)}>
                          <input className={input} aria-invalid={!!e(`${p}.year`)} inputMode="numeric" placeholder="2026" maxLength={4} value={w.year} onChange={(ev) => edit((d) => void (d.works[id].year = ev.target.value))} />
                        </Field>
                      </div>
                      <Field label="Link" error={e(`${p}.url`)} hint="An https:// link or a site page like /experiences. Leave empty if it isn’t public yet.">
                        <input className={input} aria-invalid={!!e(`${p}.url`)} type="text" inputMode="url" placeholder="https:// or /experiences" value={w.url} onChange={(ev) => edit((d) => void (d.works[id].url = ev.target.value))} />
                      </Field>
                    </div>
                  );
                })}
              </div>
            </Card>

            <Card title="EUTOPIA Experiences" note="The /experiences page and its card on the home page. All fields are required.">
              <div className="grid gap-5 md:grid-cols-2">
                <div className="grid gap-4 rounded-xl border border-line p-4">
                  <p className="font-display text-lg text-cream">Page top</p>
                  <TextField label="Small line above the headline" path="experiences.eyebrow" max={LIMITS.short} value={draft.experiences.eyebrow} error={e} onChange={(v) => edit((d) => void (d.experiences.eyebrow = v))} />
                  <TextField label="Headline" path="experiences.headline" max={LIMITS.short} value={draft.experiences.headline} error={e} onChange={(v) => edit((d) => void (d.experiences.headline = v))} />
                  <TextField label="Intro" path="experiences.intro" max={LIMITS.medium} multiline value={draft.experiences.intro} error={e} onChange={(v) => edit((d) => void (d.experiences.intro = v))} />
                </div>
                {EXP_BLOCKS.map(({ key, label }) => (
                  <div key={key} className="grid gap-4 rounded-xl border border-line p-4">
                    <p className="font-display text-lg text-cream">{label}</p>
                    <TextField label="Title" path={`experiences.${key}.title`} max={LIMITS.short} value={draft.experiences[key].title} error={e} onChange={(v) => edit((d) => void (d.experiences[key].title = v))} />
                    <TextField label="Text" path={`experiences.${key}.body`} max={LIMITS.medium} multiline value={draft.experiences[key].body} error={e} onChange={(v) => edit((d) => void (d.experiences[key].body = v))} />
                  </div>
                ))}
                <div className="grid gap-4 rounded-xl border border-line p-4">
                  <p className="font-display text-lg text-cream">Call to action</p>
                  <TextField label="Headline" path="experiences.cta.headline" max={LIMITS.short} value={draft.experiences.cta.headline} error={e} onChange={(v) => edit((d) => void (d.experiences.cta.headline = v))} />
                  <TextField label="Text" path="experiences.cta.body" max={LIMITS.medium} multiline value={draft.experiences.cta.body} error={e} onChange={(v) => edit((d) => void (d.experiences.cta.body = v))} />
                </div>
                <div className="grid gap-4 rounded-xl border border-line p-4">
                  <p className="font-display text-lg text-cream">Home page card</p>
                  <TextField label="Small line above the headline" path="experiences.spotlight.eyebrow" max={LIMITS.short} value={draft.experiences.spotlight.eyebrow} error={e} onChange={(v) => edit((d) => void (d.experiences.spotlight.eyebrow = v))} />
                  <TextField label="Headline" path="experiences.spotlight.headline" max={LIMITS.short} value={draft.experiences.spotlight.headline} error={e} onChange={(v) => edit((d) => void (d.experiences.spotlight.headline = v))} />
                  <TextField label="Text" path="experiences.spotlight.body" max={LIMITS.medium} multiline value={draft.experiences.spotlight.body} error={e} onChange={(v) => edit((d) => void (d.experiences.spotlight.body = v))} />
                  <TextField label="Link label" path="experiences.spotlight.linkLabel" max={LIMITS.short} value={draft.experiences.spotlight.linkLabel} error={e} onChange={(v) => edit((d) => void (d.experiences.spotlight.linkLabel = v))} />
                </div>
              </div>
            </Card>

            <Card title="Founders" note="Names and roles stay as they are (they’re also used in booking emails).">
              <div className="grid gap-5 md:grid-cols-2">
                {founderList.map(({ id, name }) => {
                  const f = draft.founders[id as FounderId];
                  const p = `founders.${id}`;
                  const setSocial = (i: number, k: keyof Social, v: string) => edit((d) => void (d.founders[id].socials[i][k] = v));
                  return (
                    <div key={id} className="grid gap-4 rounded-xl border border-line p-4">
                      <p className="font-display text-lg text-cream">{name}</p>
                      <Field label="Bio" error={e(`${p}.bio`)}>
                        <textarea rows={4} className={input} aria-invalid={!!e(`${p}.bio`)} maxLength={LIMITS.long} value={f.bio ?? ""} onChange={(ev) => edit((d) => void (d.founders[id].bio = ev.target.value))} />
                      </Field>
                      <Field label="Photo" error={e(`${p}.photo`)} hint="A file in public/, e.g. /founders/sayan.jpg, or an https:// image link.">
                        <input className={input} aria-invalid={!!e(`${p}.photo`)} placeholder="/founders/name.jpg" value={f.photo ?? ""} onChange={(ev) => edit((d) => void (d.founders[id].photo = ev.target.value))} />
                      </Field>
                      <div className="text-sm text-cream/90">
                        Links
                        <div className="mt-1.5 grid gap-2">
                          {f.socials.map((s, i) => (
                            <div key={i}>
                              <div className="flex gap-2">
                                <input aria-label="Link label" placeholder="LinkedIn" className={`${input} mt-0 w-32 shrink-0`} maxLength={40} value={s.label} onChange={(ev) => setSocial(i, "label", ev.target.value)} />
                                <input aria-label="Link URL" placeholder="https://" className={`${input} mt-0`} aria-invalid={!!e(`${p}.socials.${i}.href`)} value={s.href} onChange={(ev) => setSocial(i, "href", ev.target.value)} />
                                <button type="button" className={small} onClick={() => edit((d) => void d.founders[id].socials.splice(i, 1))} aria-label={`Remove link ${i + 1}`}>
                                  ✕
                                </button>
                              </div>
                              {(e(`${p}.socials.${i}.label`) || e(`${p}.socials.${i}.href`)) && (
                                <span className="mt-1 block text-xs text-red-300">{e(`${p}.socials.${i}.label`) ?? e(`${p}.socials.${i}.href`)}</span>
                              )}
                            </div>
                          ))}
                          <button type="button" className={`${small} justify-self-start`} onClick={() => edit((d) => void d.founders[id].socials.push({ label: "", href: "" }))}>
                            + Add link
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>

            <Card title="FAQ" note="Questions show in this order. An empty answer, or one starting with TODO, hides the question on the live site.">
              {draft.faq.map((f, i) => (
                <div key={i} className="grid gap-3 rounded-xl border border-line p-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-xs text-muted">
                      Q{i + 1}
                      {(!f.a.trim() || /^\s*TODO\b/i.test(f.a)) && <span className="ml-2 rounded border border-dashed border-gold/60 px-1.5 text-gold">hidden</span>}
                    </span>
                    <div className="flex gap-1.5">
                      <button type="button" className={small} disabled={i === 0} onClick={() => edit((d) => void d.faq.splice(i - 1, 0, ...d.faq.splice(i, 1)))} aria-label={`Move question ${i + 1} up`}>
                        ↑
                      </button>
                      <button type="button" className={small} disabled={i === draft.faq.length - 1} onClick={() => edit((d) => void d.faq.splice(i + 1, 0, ...d.faq.splice(i, 1)))} aria-label={`Move question ${i + 1} down`}>
                        ↓
                      </button>
                      <button type="button" className={small} onClick={() => edit((d) => void d.faq.splice(i, 1))} aria-label={`Remove question ${i + 1}`}>
                        ✕
                      </button>
                    </div>
                  </div>
                  <Field label="Question" error={e(`faq.${i}.q`)}>
                    <input className={input} aria-invalid={!!e(`faq.${i}.q`)} maxLength={LIMITS.medium} value={f.q} onChange={(ev) => edit((d) => void (d.faq[i].q = ev.target.value))} />
                  </Field>
                  <Field label="Answer" error={e(`faq.${i}.a`)}>
                    <textarea rows={3} className={input} aria-invalid={!!e(`faq.${i}.a`)} maxLength={LIMITS.long} value={f.a} onChange={(ev) => edit((d) => void (d.faq[i].a = ev.target.value))} />
                  </Field>
                </div>
              ))}
              <button type="button" className={`${small} justify-self-start`} disabled={draft.faq.length >= LIMITS.list} onClick={() => edit((d) => void d.faq.push({ q: "", a: "" }))}>
                + Add question
              </button>
            </Card>

            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted">
              <span>{rec?.updatedAt ? `Last saved ${istTime(rec.updatedAt)} IST${rec.updatedBy ? ` by ${rec.updatedBy}` : ""}` : "No edits saved yet: the site shows the original text."}</span>
              {rec?.updatedAt && (
                <button type="button" disabled={busy} onClick={reset} className="text-red-300/80 underline-offset-4 hover:underline disabled:opacity-50">
                  Reset everything to the original text
                </button>
              )}
            </div>

            <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-ink/85 backdrop-blur">
              <div className="mx-auto flex max-w-6xl items-center justify-end gap-3 px-4 py-3 sm:px-6">
                <span className="mr-auto text-sm text-muted" role="status">
                  {dirty ? "Unsaved changes" : saved ? "Saved. Live on the next page load." : "No changes"}
                </span>
                <a href="/" target="_blank" className="text-sm text-muted hover:text-cream">
                  View site ↗
                </a>
                <button type="button" disabled={!dirty || busy} onClick={() => rec && load(rec)} className="rounded-full border border-line px-5 py-2.5 text-sm text-cream disabled:opacity-40">
                  Discard
                </button>
                <button type="button" disabled={!dirty || busy} onClick={save} className="bg-foil rounded-full px-6 py-2.5 text-sm font-semibold text-ink disabled:opacity-40">
                  {busy ? "Saving…" : "Save changes"}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}
