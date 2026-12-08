import { Suspense } from "react";
import { HomeView } from "@/components/views/HomeView";
import { requirePreviewAdmin } from "@/lib/preview";

// Reads the session cookie (runtime data), so it must sit under Suspense with cacheComponents.
async function Gated() {
  await requirePreviewAdmin();
  return <HomeView preview />;
}

export default function Preview() {
  return (
    <Suspense fallback={null}>
      <Gated />
    </Suspense>
  );
}
