"use client";

import { useState } from "react";
import { Field } from "@/components/booking/BookingFlow";
import { FoilButton } from "@/components/ui/Buttons";
import { join as defaultJoin, site } from "@/content/site";
import type { JoinContent } from "@/lib/content-schema";

const EMPTY = { name: "", email: "", role: "", link: "", message: "", website: "" };
type Form = typeof EMPTY;

/** "Join": anyone can write to the founders to join the team. Falls back to a ready-written email. */
export function Join({ join = defaultJoin }: { join?: JoinContent }) {
  const [form, setForm] = useState<Form>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [problem, setProblem] = useState<string | null>(null);

  const field = (name: keyof Form) => ({
    idPrefix: "join",
    name,
    value: form[name],
    error: errors[name],
    onChange: (value: string) => {
      setForm((f) => ({ ...f, [name]: value }));
      setErrors((e) => ({ ...e, [name]: undefined }));
    },
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (status === "sending") return;
    setStatus("sending");
    setProblem(null);
    try {
      const res = await fetch("/api/join", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      if (res.ok) {
        setStatus("sent");
        return;
      }
      const body = await res.json().catch(() => ({}));
      setErrors(body.fields ?? {});
      setProblem(body.error ?? "That didn’t go through.");
    } catch {
      setProblem("We couldn’t reach the server.");
    }
    setStatus("idle");
  }

  const mailto = `mailto:${site.email}?subject=${encodeURIComponent(`Joining ${site.name}`)}&body=${encodeURIComponent(
    [form.message, form.role && `What I do: ${form.role}`, form.link && `My work: ${form.link}`, form.name].filter(Boolean).join("\n\n"),
  )}`;
  const words = join.headline.split(" ");

  return (
    <section id="join" aria-labelledby="join-title" className="px-4 py-24 sm:px-6 sm:py-32">
      <div className="mx-auto grid max-w-[1240px] gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
        <div>
          <p className="eyebrow">
            <span className="text-gold">✦</span> {join.eyebrow}
          </p>
          <h2 id="join-title" className="mt-5 max-w-[12ch] font-display text-[clamp(2.2rem,5.5vw,4.6rem)] leading-[1] font-medium tracking-[-0.025em] text-cream">
            {words.slice(0, -2).join(" ")} <span className="text-foil">{words.slice(-2).join(" ")}</span>
          </h2>
          <p className="mt-6 max-w-md leading-relaxed text-muted">{join.body}</p>
        </div>

        <div className="hairline rounded-[2rem] bg-surface p-6 sm:p-10">
          {status === "sent" ? (
            <div role="status" className="flex h-full min-h-72 flex-col items-center justify-center text-center">
              <span aria-hidden className="bg-foil grid size-16 place-items-center rounded-full text-2xl text-ink">
                ✓
              </span>
              <p className="mt-6 font-display text-2xl text-cream">We got your message, {form.name.trim().split(" ")[0]}</p>
              <p className="mt-2 max-w-sm text-muted">One of us will write back to {form.email}.</p>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="relative">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Your name" autoComplete="name" required {...field("name")} />
                <Field label="Email" type="email" autoComplete="email" required {...field("email")} />
                <Field label="What do you do?" placeholder="Design, code, video, events…" required {...field("role")} />
                <Field label="Link to your work (optional)" type="url" placeholder="https://" {...field("link")} />
                <Field label="What would you want to work on?" textarea required className="sm:col-span-2" {...field("message")} />
                {/* Honeypot: hidden from people and screen readers */}
                <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
                  <label>
                    Website
                    <input tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
                  </label>
                </div>
              </div>
              {problem && (
                <p role="alert" className="mt-5 rounded-2xl border border-gold/30 bg-gold/5 p-4 text-sm leading-relaxed text-cream">
                  {problem}{" "}
                  {!Object.values(errors).some(Boolean) && (
                    <a href={mailto} className="text-gold-light underline underline-offset-4">
                      Send it as an email instead
                    </a>
                  )}
                </p>
              )}
              <FoilButton type="submit" size="lg" className="mt-6 w-full" disabled={status === "sending"}>
                {status === "sending" ? "Sending…" : "Send to the founders"}
              </FoilButton>
              <p className="mt-3 text-center text-xs text-muted">We only use your details to reply to you.</p>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
