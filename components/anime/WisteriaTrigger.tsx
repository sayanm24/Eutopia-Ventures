"use client";

import dynamic from "next/dynamic";
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";

const NightGateScene = dynamic(() => import("./NightGateScene"), { ssr: false });

const OpenCtx = createContext<((from?: HTMLElement | null) => void) | null>(null);

/** Wrapper: clicking anywhere inside (except other links/buttons) opens the night gate scene. */
export function WisteriaTrigger({ children, className = "" }: { children: ReactNode; className?: string }) {
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLElement | null>(null);

  const show = useCallback((from?: HTMLElement | null) => {
    opener.current = from ?? (document.activeElement as HTMLElement | null);
    setOpen(true);
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    const el = opener.current;
    opener.current = null;
    if (el && el.isConnected) requestAnimationFrame(() => el.focus());
  }, []);

  return (
    <OpenCtx.Provider value={show}>
      <div
        className={`cursor-pointer ${className}`}
        onClick={(e) => {
          const hit = (e.target as HTMLElement).closest("a,button");
          if (hit) return; // other links/buttons act alone; WisteriaButton handles its own click
          show(e.currentTarget);
        }}
      >
        {children}
      </div>
      {open && <NightGateScene onClose={close} />}
    </OpenCtx.Provider>
  );
}

/** Keyboard-accessible opener; must sit inside a WisteriaTrigger. */
export function WisteriaButton({ className = "" }: { className?: string }) {
  const show = useContext(OpenCtx);
  return (
    <button
      type="button"
      data-wisteria-button=""
      onClick={(e) => show?.(e.currentTarget)}
      className={`sheen group inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border border-gold/60 px-5 text-sm font-medium text-gold-light transition-colors hover:border-gold-light hover:bg-gold/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold ${className}`}
    >
      Enter the scene
      <span aria-hidden className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5">
        ↗
      </span>
    </button>
  );
}
