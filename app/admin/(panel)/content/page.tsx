"use client";

import { useEffect, useMemo, useState } from "react";
import { adminFetch, istTime } from "@/components/admin/api";
import { Notice, PageTitle } from "@/components/admin/AdminShell";
import { founders as founderList, nav as siteNav, processTracks, statusLabel, works as workList, type FounderId, type HeadingKey, type NavItem, type SectionHeading, type WorkStatus } from "@/content/site";
import { LIMITS, navKey, type AnnouncementMode, type EditableContent } from "@/lib/content-schema";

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

/** Empty bio/photo are stored as null, so clearing a field doesn't leave the page "Unsaved". */
const toPayload = (d: Draft): EditableContent => ({
  ...d,
  founders: Object.fromEntries(
    Object.entries(d.founders).map(([id, f]) => [id, { ...f, role: f.role.trim(), bio: f.bio?.trim() || null, photo: f.photo?.trim() || null }]),
  ) as EditableContent["founders"],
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
  { key: "screenings", label: "Cinema Fan Expo (in theatre merch showcase)" },
  { key: "meetups", label: "Meetups" },
  { key: "merch", label: "Merch" },
] as const;

const HEADING_BOXES: { key: HeadingKey; label: string; note: string }[] = [
  { key: "works", label: "Selected works", note: "Home page, above the work cards." },
  { key: "trailer", label: "Product trailer", note: "Home page trailer section." },
  { key: "whyUs", label: "About (why us)", note: "Home page About section; the four cards are in “About cards”." },
  { key: "founders", label: "Founders", note: "Home page founders section." },
  { key: "faq", label: "FAQ", note: "Headline only; the “write to us” line stays in code." },
  { key: "services", label: "Services strip", note: "Studio page. Headline and highlighted part aren’t shown here; the right-hand line is." },
  { key: "process", label: "How we work", note: "Studio page, above the process plans." },
];

const ANNOUNCE_MODES: { mode: AnnouncementMode; label: string }[] = [
  { mode: "off", label: "Off" },
  { mode: "popup", label: "Pop-up gift" },
  { mode: "banner", label: "Heading at top" },
];

const flatNav = (items: readonly NavItem[]): NavItem[] => items.flatMap((n) => [n, ...flatNav(n.children ?? [])]);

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
          <span className="font-mono text-gold">TODO</span> stay hidden on the site. The Ask-AI prompt, process weeks, the booking dialog text, link targets and a few fixed UI words are still in{" "}
          <code className="font-mono text-gold-light">content/site.ts</code>.
        </Notice>
        {error && <Notice tone="error">{error}</Notice>}
        {!draft && !error && <p className="text-muted">Loading…</p>}

        {draft && (
          <>
            <Card title="Announcement" note="Shown on the home page: as a gift pop-up, as a heading strip at the top, or not at all. Buttons lead to booking a call and to an email.">
              <div role="group" aria-label="How to show the announcement" className="inline-flex w-fit rounded-full border border-line p-1">
                {ANNOUNCE_MODES.map(({ mode, label }) => {
                  const on = draft.announcement.mode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      aria-pressed={on}
                      onClick={() => edit((d) => void (d.announcement.mode = mode))}
                      className={`rounded-full px-4 py-1.5 text-sm transition-colors ${on ? "bg-foil font-semibold text-ink" : "text-muted hover:text-cream"}`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
              {e("announcement.mode") && <p className="text-xs text-red-300">{e("announcement.mode")}</p>}
              <TextField label="Headline" path="announcement.headline" max={LIMITS.short} value={draft.announcement.headline} error={e} onChange={(v) => edit((d) => void (d.announcement.headline = v))} />
              <TextField label="Text" path="announcement.body" max={LIMITS.medium} multiline value={draft.announcement.body} error={e} onChange={(v) => edit((d) => void (d.announcement.body = v))} />
              <div className="grid gap-4 sm:grid-cols-3">
                <TextField label="Call button label" path="announcement.bookLabel" max={30} value={draft.announcement.bookLabel} error={e} onChange={(v) => edit((d) => void (d.announcement.bookLabel = v))} />
                <TextField label="Email button label" path="announcement.emailLabel" max={30} value={draft.announcement.emailLabel} error={e} onChange={(v) => edit((d) => void (d.announcement.emailLabel = v))} />
                <TextField label="Email subject" path="announcement.emailSubject" max={LIMITS.short} value={draft.announcement.emailSubject} error={e} onChange={(v) => edit((d) => void (d.announcement.emailSubject = v))} />
              </div>
            </Card>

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

            <Card title="Founders" note="Names stay as they are (they’re also used in booking emails). The bio shows under the name; role shows above it.">
              <div className="grid gap-5 md:grid-cols-2">
                {founderList.map(({ id, name }) => {
                  const f = draft.founders[id as FounderId];
                  const p = `founders.${id}`;
                  const setSocial = (i: number, k: "label" | "href", v: string) => edit((d) => void (d.founders[id].socials[i][k] = v));
                  return (
                    <div key={id} className="grid gap-4 rounded-xl border border-line p-4">
                      <p className="font-display text-lg text-cream">{name}</p>
                      <TextField label="Role" path={`${p}.role`} max={60} value={f.role} error={e} onChange={(v) => edit((d) => void (d.founders[id].role = v))} />
                      <Field label="Bio" error={e(`${p}.bio`)} hint="Empty or starting with TODO: nothing is shown.">
                        <textarea rows={4} className={input} aria-invalid={!!e(`${p}.bio`)} maxLength={LIMITS.long} value={f.bio ?? ""} onChange={(ev) => edit((d) => void (d.founders[id].bio = ev.target.value))} />
                      </Field>
                      <Field label="Photo" error={e(`${p}.photo`)} hint="A file in public/, e.g. /founders/sayan.jpg, or an https:// image link.">
                        <input className={input} aria-invalid={!!e(`${p}.photo`)} placeholder="/founders/name.jpg" value={f.photo ?? ""} onChange={(ev) => edit((d) => void (d.founders[id].photo = ev.target.value))} />
                      </Field>
                      <div className="text-sm text-cream/90">
                        Links
                        <div className="mt-1.5 grid gap-2">
                          {f.socials.map((s, i) => (
                            <div key={i} className="grid gap-2 rounded-xl border border-line/70 p-3">
                              {/* Row 1: name shown + QR code / word choice + remove. Row 2: the link. */}
                              <div className="flex flex-wrap items-center gap-2">
                                <input aria-label={`Link ${i + 1} name`} placeholder="Name, e.g. LinkedIn" className={`${input} mt-0 w-auto min-w-0 flex-1 basis-40`} maxLength={40} value={s.label} onChange={(ev) => setSocial(i, "label", ev.target.value)} />
                                <div role="radiogroup" aria-label={`Link ${i + 1} shows as`} className="flex shrink-0 rounded-full border border-line p-0.5 text-xs">
                                  {(["qr", "word"] as const).map((m) => {
                                    const on = (s.show ?? (/(linkedin|github)\.com/i.test(s.href) ? "qr" : "word")) === m;
                                    return (
                                      <button
                                        key={m} type="button" role="radio" aria-checked={on}
                                        className={`rounded-full px-3 py-1 ${on ? "bg-gold/20 text-cream" : "text-muted hover:text-cream"}`}
                                        onClick={() => edit((d) => void (d.founders[id].socials[i].show = m))}
                                      >
                                        {m === "qr" ? "QR code" : "Word"}
                                      </button>
                                    );
                                  })}
                                </div>
                                <button type="button" className={`${small} shrink-0`} onClick={() => edit((d) => void d.founders[id].socials.splice(i, 1))} aria-label={`Remove link ${i + 1}`}>
                                  ✕
                                </button>
                              </div>
                              <input aria-label={`Link ${i + 1} URL`} placeholder="Link, e.g. https://linkedin.com/in/…" className={`${input} mt-0`} aria-invalid={!!e(`${p}.socials.${i}.href`)} value={s.href} onChange={(ev) => setSocial(i, "href", ev.target.value)} />
                              {(e(`${p}.socials.${i}.label`) || e(`${p}.socials.${i}.href`)) && (
                                <span className="mt-1 block text-xs text-red-300">{e(`${p}.socials.${i}.label`) ?? e(`${p}.socials.${i}.href`)}</span>
                              )}
                            </div>
                          ))}
                          <button type="button" className={`${small} justify-self-start`} onClick={() => edit((d) => void d.founders[id].socials.push({ label: "", href: "", show: "word" }))}>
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


            <Card title="About cards" note="The four cards in the About section (heading is under “Section headings”). Icons stay in order of the first four.">
              {e("whyUsItems") && <p className="text-xs text-red-300">{e("whyUsItems")}</p>}
              {draft.whyUsItems.map((w, i) => (
                <div key={i} className="grid gap-3 rounded-xl border border-line p-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-xs text-muted">Card {i + 1}</span>
                    <div className="flex gap-1.5">
                      <button type="button" className={small} disabled={i === 0} onClick={() => edit((d) => void d.whyUsItems.splice(i - 1, 0, ...d.whyUsItems.splice(i, 1)))} aria-label={`Move card ${i + 1} up`}>
                        ↑
                      </button>
                      <button type="button" className={small} disabled={i === draft.whyUsItems.length - 1} onClick={() => edit((d) => void d.whyUsItems.splice(i + 1, 0, ...d.whyUsItems.splice(i, 1)))} aria-label={`Move card ${i + 1} down`}>
                        ↓
                      </button>
                      <button type="button" className={small} onClick={() => edit((d) => void d.whyUsItems.splice(i, 1))} aria-label={`Remove card ${i + 1}`}>
                        ✕
                      </button>
                    </div>
                  </div>
                  <TextField label="Title" path={`whyUsItems.${i}.title`} max={LIMITS.short} value={w.title} error={e} onChange={(v) => edit((d) => void (d.whyUsItems[i].title = v))} />
                  <TextField label="Text" path={`whyUsItems.${i}.body`} max={LIMITS.medium} multiline value={w.body} error={e} onChange={(v) => edit((d) => void (d.whyUsItems[i].body = v))} />
                </div>
              ))}
              <button type="button" className={`${small} justify-self-start`} disabled={draft.whyUsItems.length >= LIMITS.list} onClick={() => edit((d) => void d.whyUsItems.push({ title: "", body: "" }))}>
                + Add card
              </button>
            </Card>

            <Card title="Section headings" note="Small line, headline and side text of each section. “Highlighted part” is shown in gold after the headline.">
              <div className="grid gap-5 md:grid-cols-2">
                {HEADING_BOXES.map(({ key, label, note }) => (
                  <div key={key} className="grid gap-4 rounded-xl border border-line p-4">
                    <div>
                      <p className="font-display text-lg text-cream">{label}</p>
                      <p className="text-xs text-muted">{note}</p>
                    </div>
                    {(["eyebrow", "headline", "accent", "body"] as (keyof SectionHeading)[]).map((k) => (
                      <TextField
                        key={k}
                        label={{ eyebrow: "Small line", headline: "Headline", accent: "Highlighted part (optional)", body: "Side text (optional)" }[k]}
                        path={`sections.${key}.${k}`}
                        max={k === "body" ? LIMITS.medium : LIMITS.short}
                        multiline={k === "body"}
                        value={draft.sections[key][k]}
                        error={e}
                        onChange={(v) => edit((d) => void (d.sections[key][k] = v))}
                      />
                    ))}
                  </div>
                ))}
              </div>
            </Card>

            <div className="grid gap-6 lg:grid-cols-2">
              <Card title="Join" note="The “Want to build with us?” section on the Studio page. The last two words of the headline are shown in gold.">
                <TextField label="Small line" path="join.eyebrow" max={LIMITS.short} value={draft.join.eyebrow} error={e} onChange={(v) => edit((d) => void (d.join.eyebrow = v))} />
                <TextField label="Headline" path="join.headline" max={LIMITS.short} value={draft.join.headline} error={e} onChange={(v) => edit((d) => void (d.join.headline = v))} />
                <TextField label="Text" path="join.body" max={LIMITS.medium} multiline value={draft.join.body} error={e} onChange={(v) => edit((d) => void (d.join.body = v))} />
              </Card>
              <Card title="Studio card" note="The home page card that leads to /studio, and the top of the Studio page.">
                <TextField label="Small line" path="studioCard.eyebrow" max={LIMITS.short} value={draft.studioCard.eyebrow} error={e} onChange={(v) => edit((d) => void (d.studioCard.eyebrow = v))} />
                <TextField label="Headline" path="studioCard.headline" max={LIMITS.short} value={draft.studioCard.headline} error={e} onChange={(v) => edit((d) => void (d.studioCard.headline = v))} />
                <TextField label="Text" path="studioCard.body" max={LIMITS.medium} multiline value={draft.studioCard.body} error={e} onChange={(v) => edit((d) => void (d.studioCard.body = v))} />
                <TextField label="Link label" path="studioCard.linkLabel" max={LIMITS.short} value={draft.studioCard.linkLabel} error={e} onChange={(v) => edit((d) => void (d.studioCard.linkLabel = v))} />
              </Card>
            </div>

            <Card title="Menu labels" note="The words in the sidebar and footer menu. Where each link goes stays fixed.">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {flatNav(siteNav).map((n) => {
                  const k = navKey(n.href);
                  return <TextField key={k} label={`${n.label} (${n.href})`} path={`nav.${k}`} max={30} value={draft.nav[k] ?? ""} error={e} onChange={(v) => edit((d) => void (d.nav[k] = v))} />;
                })}
              </div>
            </Card>

            <Card title="Process plans" note="Studio page, “How we work”. Track and step names, summaries and bullet points. Weeks and the step order stay in code.">
              {processTracks.map((t) => {
                const tr = draft.process[t.id];
                const tp = `process.${t.id}`;
                return (
                  <div key={t.id} className="grid gap-4 rounded-xl border border-line p-4">
                    <p className="font-display text-lg text-cream">{t.label} <span className="font-mono text-xs text-muted">· {t.weeks} weeks</span></p>
                    <TextField label="Track name (tab)" path={`${tp}.label`} max={40} value={tr.label} error={e} onChange={(v) => edit((d) => void (d.process[t.id].label = v))} />
                    <div className="grid gap-4 md:grid-cols-2">
                      {tr.steps.map((st, n) => {
                        const sp = `${tp}.steps.${n}`;
                        return (
                          <div key={n} className="grid gap-3 rounded-xl border border-line/70 p-3">
                            <span className="font-mono text-xs text-muted">
                              Step {n + 1} · {t.steps[n].start === t.steps[n].end ? `week ${t.steps[n].start}` : `weeks ${t.steps[n].start}–${t.steps[n].end}`}
                            </span>
                            <TextField label="Name" path={`${sp}.name`} max={60} value={st.name} error={e} onChange={(v) => edit((d) => void (d.process[t.id].steps[n].name = v))} />
                            <TextField label="Summary" path={`${sp}.summary`} max={LIMITS.medium} multiline value={st.summary} error={e} onChange={(v) => edit((d) => void (d.process[t.id].steps[n].summary = v))} />
                            <div className="text-sm text-cream/90">
                              Bullet points
                              {e(`${sp}.points`) && <span className="mt-1 block text-xs text-red-300">{e(`${sp}.points`)}</span>}
                              <div className="mt-1.5 grid gap-2">
                                {st.points.map((pt, k) => (
                                  <div key={k}>
                                    <div className="flex gap-2">
                                      <input aria-label={`Point ${k + 1}`} className={`${input} mt-0`} aria-invalid={!!e(`${sp}.points.${k}`)} maxLength={150} value={pt} onChange={(ev) => edit((d) => void (d.process[t.id].steps[n].points[k] = ev.target.value))} />
                                      <button type="button" className={small} onClick={() => edit((d) => void d.process[t.id].steps[n].points.splice(k, 1))} aria-label={`Remove point ${k + 1}`}>
                                        ✕
                                      </button>
                                    </div>
                                    {e(`${sp}.points.${k}`) && <span className="mt-1 block text-xs text-red-300">{e(`${sp}.points.${k}`)}</span>}
                                  </div>
                                ))}
                                <button type="button" className={`${small} justify-self-start`} disabled={st.points.length >= LIMITS.list} onClick={() => edit((d) => void d.process[t.id].steps[n].points.push(""))}>
                                  + Add point
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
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
