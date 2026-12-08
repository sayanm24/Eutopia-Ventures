import type { ReactNode } from "react";

const pill =
  "pointer-events-none rounded-full border border-gold/60 bg-ink/90 px-2.5 py-1 font-mono text-[0.62rem] uppercase tracking-[0.14em] text-gold-light";

/** Admin-preview marker for things visitors cannot see. Block mode wraps children; inline mode is just the pill. */
export function HiddenTag({
  children,
  label = "Hidden from visitors",
  inline = false,
}: {
  children?: ReactNode;
  label?: string;
  inline?: boolean;
}) {
  if (inline) return <span className={`hidden-tag inline-flex items-center whitespace-nowrap ${pill}`}>{label}</span>;
  return (
    <div className="hidden-tag relative rounded-[2rem] outline-2 -outline-offset-2 outline-dashed outline-gold/70">
      <span className={`absolute top-3 left-3 z-20 ${pill}`}>{label}</span>
      {children}
    </div>
  );
}
