"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { MotionConfig } from "framer-motion";
import type { FounderId } from "@/content/site";

type BookingCtx = {
  isOpen: boolean;
  founder: FounderId | null;
  open: (founder?: FounderId) => void;
  close: () => void;
};

const Ctx = createContext<BookingCtx | null>(null);

/** Opens the "Let's talk" modal; on small screens it routes to /book instead. */
export function BookingProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setOpen] = useState(false);
  const [founder, setFounder] = useState<FounderId | null>(null);
  const router = useRouter();

  const open = useCallback(
    (f?: FounderId) => {
      if (window.matchMedia("(max-width: 639px)").matches) {
        router.push(f ? `/book?founder=${f}` : "/book");
        return;
      }
      setFounder(f ?? null);
      setOpen(true);
    },
    [router],
  );
  const close = useCallback(() => setOpen(false), []);

  const value = useMemo(() => ({ isOpen, founder, open, close }), [isOpen, founder, open, close]);
  return (
    <MotionConfig reducedMotion="user">
      <Ctx.Provider value={value}>{children}</Ctx.Provider>
    </MotionConfig>
  );
}

export function useBooking() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useBooking must be used inside <BookingProvider>");
  return ctx;
}
