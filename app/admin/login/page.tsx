import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginCard } from "./LoginCard";

export const metadata: Metadata = { title: "Admin sign-in", robots: { index: false, follow: false } };

export default function Page() {
  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <Suspense fallback={null}>
        <LoginCard />
      </Suspense>
    </main>
  );
}
