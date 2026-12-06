"use client";

import { GoogleAuthProvider, signInWithPopup, signOut } from "firebase/auth";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { LogoMark } from "@/components/brand/Logo";
import { FoilButton } from "@/components/ui/Buttons";
import { clientAuth, firebaseClientConfigured } from "@/lib/firebase/client";

async function exchange(idToken: string) {
  const res = await fetch("/api/admin/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, ...data } as { ok: boolean; refresh?: boolean; error?: string };
}

export function LoginCard() {
  const router = useRouter();
  const next = useSearchParams().get("next");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const signIn = async () => {
    setBusy(true);
    setError(null);
    try {
      const auth = clientAuth();
      const cred = await signInWithPopup(auth, new GoogleAuthProvider());
      let r = await exchange(await cred.user.getIdToken());
      // First sign-in: the server just granted the admin claim, so get a token that carries it.
      if (r.refresh) r = await exchange(await cred.user.getIdToken(true));
      // The session cookie is all we need; don't keep a client-side Firebase session around.
      await signOut(auth);
      if (!r.ok) throw new Error(r.error ?? "Sign-in failed.");
      router.replace(next?.startsWith("/admin") ? next : "/admin");
      router.refresh();
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setError(/popup-closed|cancelled-popup/.test(msg) ? "Sign-in was cancelled." : msg.replace(/^Firebase: /, ""));
      setBusy(false);
    }
  };

  return (
    <div className="hairline w-full max-w-sm rounded-[1.75rem] bg-surface p-8 text-center">
      <LogoMark className="mx-auto w-16" />
      <h1 className="mt-6 font-display text-3xl font-medium text-cream">Admin</h1>
      <p className="mt-2 text-sm text-muted">Founders only. Sign in with your Google account.</p>
      {firebaseClientConfigured ? (
        <FoilButton className="mt-8 w-full" onClick={signIn} disabled={busy}>
          {busy ? "Signing in…" : "Continue with Google"}
        </FoilButton>
      ) : (
        <p className="mt-8 text-sm text-gold-light">Firebase web config is missing. See .env.example.</p>
      )}
      {error && (
        <p role="alert" className="mt-4 text-sm text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}
