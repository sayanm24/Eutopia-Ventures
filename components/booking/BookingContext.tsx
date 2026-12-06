"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { MotionConfig } from "framer-motion";

type BookingCtx = { isOpen: boolean; open: () => void; close: () => void };

const Ctx = createContext<BookingCtx | null>(null);

/** Opens the "Let's talk" modal; on small screens it routes to /book instead. */
export function BookingProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setOpen] = useState(false);
  const router = useRouter();

  const open = useCallback(() => {
    if (window.matchMedia("(max-width: 639px)").matches) router.push("/book");
    else setOpen(true);
  }, [router]);
  const close = useCallback(() => setOpen(false), []);

  const value = useMemo(() => ({ isOpen, open, close }), [isOpen, open, close]);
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
