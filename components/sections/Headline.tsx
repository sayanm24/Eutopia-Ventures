import type { SectionHeading } from "@/content/site";

/** Headline text with its gold-foil tail (either part may be empty). */
export function Headline({ h }: { h: Pick<SectionHeading, "headline" | "accent"> }) {
  return (
    <>
      {h.headline}
      {h.headline && h.accent ? " " : ""}
      {h.accent && <span className="text-foil">{h.accent}</span>}
    </>
  );
}
