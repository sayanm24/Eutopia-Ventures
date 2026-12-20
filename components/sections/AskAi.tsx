"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { aiMark } from "@/components/ui/BrandIcons";
import { askAi } from "@/content/site";

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers / insecure contexts
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

/** "Ask your AI about us": opens popular assistants with our prompt, or copies it where prefill isn't supported. */
export function AskAi() {
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const onCopyOpen = async (name: string) => {
    // Copy first (needs the click's user activation), then let the link open normally.
    const ok = await copy(askAi.prompt);
    setToast(ok ? `Prompt copied. Paste it into ${name}.` : `Couldn’t copy. Select the prompt above and copy it.`);
  };

  return (
    <section id="askai" aria-labelledby="askai-title" className="px-4 py-24 sm:px-6 sm:py-28">
      <div className="hairline relative mx-auto max-w-[1240px] overflow-hidden rounded-[2rem] frost p-7 sm:p-12">
        <div aria-hidden className="pointer-events-none absolute -bottom-40 -left-20 size-[28rem] rounded-full bg-gold/10 blur-3xl" />
        <div className="relative grid gap-10 lg:grid-cols-[1fr_1fr] lg:gap-16">
          <div>
            <p className="eyebrow">
              <span className="text-gold">✦</span> Don’t take our word for it
            </p>
            <h2
              id="askai-title"
              className="mt-5 font-display text-[clamp(2rem,4.5vw,3.6rem)] font-medium leading-[1] tracking-[-0.025em] text-cream"
            >
              Ask your AI <span className="text-foil">about us</span>
            </h2>
            <p className="mt-5 max-w-md leading-relaxed text-muted">
              Open your favourite assistant with this question ready to go. Where a site can’t take a prefilled question, we copy it for you to paste.
            </p>
          </div>

          <div>
            <figure className="glass rounded-2xl p-5">
              <figcaption className="eyebrow">Prompt</figcaption>
              <p className="mt-3 font-mono text-sm leading-relaxed text-cream/90 select-all">{askAi.prompt}</p>
            </figure>

            <ul className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {askAi.targets.map((t) => {
                const prefill = t.url.includes("{q}");
                const href = prefill ? t.url.replace("{q}", encodeURIComponent(askAi.prompt)) : t.url;
                return (
                  <li key={t.name}>
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={prefill ? undefined : () => onCopyOpen(t.name)}
                      className="sheen group flex h-12 items-center justify-between gap-2 glass rounded-2xl px-4 text-sm text-cream transition-colors duration-300 hover:bg-white/[0.06] hover:text-gold-light hover:outline hover:outline-1 hover:-outline-offset-1 hover:outline-gold/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span className="shrink-0 text-gold-light">{aiMark(t.name, "size-5")}</span>
                        <span className="truncate">{t.name}</span>
                      </span>
                      <span aria-hidden className="text-xs text-muted group-hover:text-gold-light">
                        {prefill ? "↗" : "⧉ ↗"}
                      </span>
                      <span className="sr-only">{prefill ? " (opens in a new tab)" : " (copies the prompt, opens in a new tab)"}</span>
                    </a>
                  </li>
                );
              })}
            </ul>
            <p className="mt-3 text-xs text-muted">⧉ copies the prompt first. Answers come from the AI, not from us.</p>
          </div>
        </div>
      </div>

      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-[95] flex justify-center px-4">
        <AnimatePresence>
          {toast && (
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              className="hairline rounded-full bg-surface-2 px-5 py-3 text-sm text-cream shadow-2xl"
            >
              {toast}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
