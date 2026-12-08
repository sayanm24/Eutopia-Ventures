import { Suspense } from "react";
import { StudioView } from "@/components/views/StudioView";
import { requirePreviewAdmin } from "@/lib/preview";

// Reads the session cookie (runtime data), so it must sit under Suspense with cacheComponents.
async function Gated() {
  await requirePreviewAdmin();
  return <StudioView preview />;
}

export default function Preview() {
  return (
    <Suspense fallback={null}>
      <Gated />
    </Suspense>
  );
}
