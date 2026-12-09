import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { LogoLockup } from "@/components/brand/Logo";
import { TimeIn } from "@/components/ui/Clock";
import { site } from "@/content/site";
import { getSiteSettings } from "@/lib/db";
import { firebaseAdminConfigured } from "@/lib/firebase/admin";

export const metadata: Metadata = {
  title: "Back soon",
  robots: { index: false, follow: false },
};

async function Message() {
  await connection();
  let text: string | null = null;
  if (firebaseAdminConfigured) {
    try {
      text = (await getSiteSettings()).maintenanceMessage;
    } catch {
      /* show the default */
    }
  }
  return <>{text || "We’re making a few changes to the site. It’ll be back shortly."}</>;
}

export default function MaintenancePage() {
  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden px-6 py-16">
      <div aria-hidden className="pointer-events-none absolute top-1/2 left-1/2 size-[40rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold/[0.08] blur-3xl" />
      <div className="relative max-w-xl text-center">
        <LogoLockup className="mx-auto text-lg" />
        <p className="eyebrow mt-12">
          <span className="text-gold">✦</span> Under maintenance
        </p>
        <h1 className="mt-5 font-display text-[clamp(2.4rem,7vw,4.4rem)] font-medium leading-[1] tracking-[-0.025em] text-cream">
          Back <span className="text-foil">very soon</span>
        </h1>
        <p className="mt-6 text-lg leading-relaxed text-muted">
          <Suspense fallback="We’re making a few changes to the site. It’ll be back shortly.">
            <Message />
          </Suspense>
        </p>
        <p className="mt-8 text-muted">
          Need us now? Write to{" "}
          <a href={`mailto:${site.email}`} className="text-cream underline decoration-gold/40 underline-offset-4 hover:text-gold-light">
            {site.email}
          </a>
        </p>
        <p className="eyebrow mt-12">
          {site.location.split(",")[0]} · <TimeIn timeZone={site.timeZone} suffix="IST" className="text-gold-light" />
        </p>
      </div>
    </main>
  );
}
