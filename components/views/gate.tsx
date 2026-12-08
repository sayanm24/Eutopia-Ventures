import type { ReactNode } from "react";
import { HiddenTag } from "@/components/ui/HiddenTag";
import type { Shown } from "@/lib/visibility-schema";

/** Renders a section per its visibility decision: normal, wrapped in a "hidden" tag (admin preview), or nothing. */
export function Gate({ shown, children }: { shown: Shown; children: ReactNode }) {
  if (!shown) return null;
  return shown === "tagged" ? <HiddenTag>{children}</HiddenTag> : <>{children}</>;
}

/** Fixed notice on a previewed page that visitors cannot open. */
export function HiddenPageNotice({ shown }: { shown: Shown }) {
  if (shown !== "tagged") return null;
  return (
    <div className="pointer-events-none fixed bottom-4 left-1/2 z-50 -translate-x-1/2">
      <HiddenTag inline label="This page is hidden from visitors" />
    </div>
  );
}

/** Status badge text: null hides it. In preview a hidden badge is still shown so admins can see it. */
export const statusFor = (shown: Shown, status: string) => (shown ? status : null);
