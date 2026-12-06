"use client";

import { Notice, PageTitle } from "@/components/admin/AdminShell";
import { askAi, booking, faq, founders, hero, processTracks, services, site, statusLabel, whyUs, works } from "@/content/site";

const isTodo = (v: unknown) => v === null || (typeof v === "string" && v.includes("TODO")) || (Array.isArray(v) && v.length === 0);

function Val({ v }: { v: unknown }) {
  if (isTodo(v)) return <span className="rounded border border-dashed border-gold/60 px-1.5 font-mono text-xs text-gold">TODO</span>;
  if (Array.isArray(v)) return <span>{v.map((x) => (typeof x === "object" ? (x as { label?: string }).label ?? JSON.stringify(x) : String(x))).join(", ")}</span>;
  return <span>{String(v)}</span>;
}

function Table({ rows }: { rows: [string, unknown][] }) {
  return (
    <table className="w-full text-sm">
      <tbody>
        {rows.map(([k, v]) => (
          <tr key={k} className="border-t border-line align-top">
            <th scope="row" className="w-44 py-2.5 pr-4 text-left font-normal text-muted">
              {k}
            </th>
            <td className="py-2.5 text-cream/90">
              <Val v={v} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="hairline rounded-2xl bg-surface p-5 sm:p-6">
      <h2 className="mb-3 font-display text-xl text-cream">{title}</h2>
      {children}
    </section>
  );
}

/** Everything that drives the public site, read-only. Edits happen in content/site.ts and ship with a deploy. */
export default function ContentPage() {
  const todos = [
    ...[site.phone, site.domain].filter(isTodo).map(() => 1),
    ...(site.socials.length ? [] : [1]),
    ...works.flatMap((w) => [w.oneLiner, w.year, w.url, w.tags].filter(isTodo)),
    ...founders.flatMap((f) => [f.bio, f.photo, f.socials].filter(isTodo)),
    ...faq.filter((f) => f.todo),
  ].length;

  return (
    <>
      <PageTitle title="Content" />
      <div className="grid gap-6">
        <Notice>
          Read-only. All site text lives in <code className="font-mono text-gold-light">content/site.ts</code>: edit it there and deploy. {todos} fields are still marked{" "}
          <span className="font-mono text-gold">TODO</span> (some, like a missing URL for a product in development, are expected).
        </Notice>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card title="Studio">
            <Table
              rows={[
                ["Name", site.name],
                ["Email", site.email],
                ["Location", site.location],
                ["Status", site.status],
                ["Phone", site.phone],
                ["Domain", site.domain],
                ["Company socials", site.socials],
                ["Hero headline", hero.headline],
                ["Services", services],
              ]}
            />
          </Card>
          <Card title="Booking">
            <Table
              rows={[
                ["Call", `${booking.durationMinutes} min · ${booking.medium}`],
                ["Intro", booking.intro],
                ["Default notice", `${booking.minNoticeHours} h`],
                ["Default horizon", `${booking.horizonDays} days`],
                ["Ask-AI prompt", askAi.prompt],
              ]}
            />
          </Card>
        </div>

        <Card title="Works">
          <div className="grid gap-5 md:grid-cols-2">
            {works.map((w) => (
              <div key={w.id} className="rounded-xl border border-line p-4">
                <p className="font-display text-lg text-cream">
                  {w.name} <span className="ml-2 text-xs text-muted">{statusLabel[w.status]}</span>
                </p>
                <Table
                  rows={[
                    ["One-liner", w.oneLiner],
                    ["Tags", w.tags],
                    ["Year", w.year],
                    ["URL", w.url],
                  ]}
                />
              </div>
            ))}
          </div>
        </Card>

        <Card title="Founders">
          <div className="grid gap-5 md:grid-cols-2">
            {founders.map((f) => (
              <div key={f.id} className="rounded-xl border border-line p-4">
                <p className="font-display text-lg text-cream">{f.name}</p>
                <Table
                  rows={[
                    ["Role", f.role],
                    ["Bio", f.bio],
                    ["Photo", f.photo],
                    ["Links", f.socials],
                  ]}
                />
              </div>
            ))}
          </div>
        </Card>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card title="FAQ">
            <Table rows={faq.map((f) => [f.q, f.todo ? null : f.a])} />
          </Card>
          <Card title="Why us · Process">
            <Table
              rows={[
                ...whyUs.map((w, i) => [`Point ${i + 1}`, w.title] as [string, unknown]),
                ...processTracks.map((t) => [`Plan: ${t.label}`, `${t.weeks} weeks · ${t.steps.length} steps (week ranges TODO: confirm)`] as [string, unknown]),
              ]}
            />
          </Card>
        </div>
      </div>
    </>
  );
}
