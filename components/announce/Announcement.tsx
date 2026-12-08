"use client";

import type { Announcement as A } from "@/lib/content-schema";
import { GiftPopup } from "./GiftPopup";
import { TopBanner } from "./TopBanner";

/** Site announcement: off, a wrapped-gift popup, or a typewriter banner at the top of the page. */
export function Announcement({ a, email }: { a: A; email: string }) {
  if (a.mode === "popup") return <GiftPopup a={a} email={email} />;
  if (a.mode === "banner") return <TopBanner a={a} email={email} />;
  return null;
}
