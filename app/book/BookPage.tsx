"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BookingFlow } from "@/components/booking/BookingFlow";
import { LogoMark } from "@/components/brand/Logo";
import { founders, type FounderId } from "@/content/site";

export function BookPage() {
  const q = useSearchParams().get("founder");
  const founder = founders.some((f) => f.id === q) ? (q as FounderId) : null;
  return (
    <main className="min-h-dvh px-3 pt-4 pb-10 sm:px-6">
      <div className="mx-auto max-w-[880px]">
        <div className="flex items-center justify-between px-2 py-2">
          <Link href="/" className="flex items-center gap-3 text-sm text-muted hover:text-cream">
            <LogoMark className="w-9" />← Back to site
          </Link>
        </div>
        <div className="hairline mt-3 overflow-hidden rounded-[1.75rem] bg-surface">
          <BookingFlow key={founder ?? "any"} initialFounder={founder} />
        </div>
      </div>
    </main>
  );
}
