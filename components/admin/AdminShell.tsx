"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LogoMark } from "@/components/brand/Logo";
import { adminFetch } from "@/components/admin/api";

const links = [
  { href: "/admin", label: "Bookings" },
  { href: "/admin/availability", label: "Availability" },
  { href: "/admin/content", label: "Content" },
  { href: "/admin/visibility", label: "Visibility" },
  { href: "/admin/settings", label: "Settings" },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);
  const [maintenance, setMaintenance] = useState(false);

  useEffect(() => {
    // A failed fetch (offline, 5xx) is not "signed out" (adminFetch handles 401):
    // retry when the browser comes back online, and once more after 30s.
    let needEmail = true;
    let needSettings = true;
    const loadEmail = () =>
      adminFetch<{ admin: { email: string } }>("/api/admin/session").then((r) => {
        if (r.ok) {
          needEmail = false;
          setEmail(r.data.admin.email);
        }
      });
    const check = () =>
      adminFetch<{ settings: { maintenance: boolean } }>("/api/admin/settings").then((r) => {
        if (r.ok) {
          needSettings = false;
          setMaintenance(r.data.settings.maintenance);
        }
      });
    const retry = () => {
      if (needEmail) loadEmail();
      if (needSettings) check();
    };
    loadEmail();
    check();
    const timer = window.setTimeout(retry, 30_000);
    window.addEventListener("online", retry);
    window.addEventListener("eu:settings-changed", check);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("online", retry);
      window.removeEventListener("eu:settings-changed", check);
    };
  }, []);

  const signOut = async () => {
    // Only leave once the cookie is really cleared; otherwise the user would look signed out but stay signed in.
    const res = await fetch("/api/admin/session", { method: "DELETE" }).catch(() => null);
    if (!res?.ok) return window.alert("Couldn’t sign out. Check your connection and try again.");
    router.replace("/admin/login");
  };

  return (
    <div className="min-h-dvh">
      {maintenance && (
        <div role="status" className="bg-foil px-4 py-2 text-center text-sm font-medium text-ink">
          Maintenance mode is ON: visitors see the maintenance page.{" "}
          <Link href="/admin/settings" className="underline">
            Turn it off
          </Link>
        </div>
      )}
      <header className="sticky top-0 z-40 border-b border-line bg-ink/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
          <Link href="/admin" className="flex items-center gap-3">
            <LogoMark className="w-9" />
            <span className="font-display text-sm tracking-wide text-cream">Admin</span>
          </Link>
          <nav aria-label="Admin" className="order-3 -mx-1 flex w-full gap-1 overflow-x-auto sm:order-none sm:w-auto">
            {links.map((l) => {
              const active = l.href === "/admin" ? path === "/admin" : path.startsWith(l.href);
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  aria-current={active ? "page" : undefined}
                  className={`shrink-0 rounded-full px-4 py-2 text-sm transition-colors ${active ? "bg-gold/15 text-gold-light" : "text-muted hover:text-cream"}`}
                >
                  {l.label}
                </Link>
              );
            })}
          </nav>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <Link href="/" className="text-muted hover:text-cream">
              View site ↗
            </Link>
            {email && <span className="hidden text-muted md:inline">{email}</span>}
            <button type="button" onClick={signOut} className="rounded-full border border-line px-4 py-2 text-cream hover:border-gold/60">
              Sign out
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6 sm:py-10">{children}</main>
    </div>
  );
}

export function PageTitle({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <h1 className="font-display text-4xl font-medium tracking-[-0.02em] text-cream">{title}</h1>
      {children}
    </div>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "error" | "ok"; children: React.ReactNode }) {
  const cls = tone === "error" ? "border-red-400/40 bg-red-400/5 text-red-200" : tone === "ok" ? "border-gold/40 bg-gold/10 text-gold-light" : "border-line bg-surface text-cream/90";
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`rounded-2xl border px-5 py-4 text-sm leading-relaxed ${cls}`}>
      {children}
    </div>
  );
}
