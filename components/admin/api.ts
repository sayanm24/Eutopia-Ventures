"use client";

/** JSON fetch for admin APIs. On 401 it sends the user to the login page. */
export async function adminFetch<T>(url: string, init?: RequestInit): Promise<{ ok: true; data: T } | { ok: false; status: number; error: string; fields?: Record<string, string> }> {
  try {
    const res = await fetch(url, {
      ...init,
      cache: "no-store",
      headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) {
      // Full page load on purpose: drops all in-memory admin state.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.href = `/admin/login?next=${encodeURIComponent(window.location.pathname)}`;
      return { ok: false, status: 401, error: "Signed out." };
    }
    if (!res.ok) return { ok: false, status: res.status, error: data.error ?? `Request failed (${res.status}).`, fields: data.fields };
    return { ok: true, data: data as T };
  } catch {
    return { ok: false, status: 0, error: "Couldn’t reach the server." };
  }
}

export const istTime = (iso: string, opts: Intl.DateTimeFormatOptions = {}) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false, ...opts }).format(new Date(iso));
