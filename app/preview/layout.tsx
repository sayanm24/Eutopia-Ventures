import type { Metadata } from "next";

// Admin-only previews (proxy.ts rewrites /, /studio, /experiences here for signed-in admins).
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function PreviewLayout({ children }: { children: React.ReactNode }) {
  return children;
}
