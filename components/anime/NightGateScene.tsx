"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/**
 * Full-screen "night gate": the animated wisteria-lane scene (original Eutopia characters) that cuts itself open to the
 * anime shop, con calendar and food guide. It is one self-contained page, shown in a same-origin frame so its WebGL,
 * styles and scroll never touch the site. It shows its own Close button and asks us to close with a postMessage.
 */

const FADE_MS = 400;
const SRC = "/media/anime/night-gate.html";
const STILL = "/media/anime/night-gate.webp";

export default function NightGateScene({ onClose }: { onClose: () => void }) {
  const [visible, setVisible] = useState(false);
  const [closing, setClosing] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const timer = useRef(0);

  const requestClose = useCallback(() => {
    if (timer.current) return;
    setClosing(true);
    timer.current = window.setTimeout(onClose, FADE_MS);
  }, [onClose]);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setVisible(true));
    const { body } = document;
    const prevOverflow = body.style.overflow;
    body.style.overflow = "hidden";
    closeRef.current?.focus({ preventScroll: true });
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer.current);
      timer.current = 0;
      body.style.overflow = prevOverflow;
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") requestClose();
    };
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== frameRef.current?.contentWindow) return;
      if ((e.data as { type?: string } | null)?.type === "eutopia-gate-close") requestClose();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("message", onMessage);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("message", onMessage);
    };
  }, [requestClose]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Anime conventions and fandom expos: the night gate"
      className={`fixed inset-0 z-[100] overflow-hidden bg-black transition-opacity duration-400 ease-out ${
        visible && !closing ? "opacity-100" : "opacity-0"
      }`}
    >
      <div aria-hidden className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${STILL})` }} />
      <iframe
        ref={frameRef}
        src={SRC}
        title="Eutopia night gate"
        onLoad={() => {
          setLoaded(true);
          frameRef.current?.focus({ preventScroll: true });
        }}
        className={`absolute inset-0 size-full border-0 transition-opacity duration-500 ${loaded ? "opacity-100" : "opacity-0"}`}
      />
      {/* Only while the scene loads; after that it shows its own Close button */}
      {!loaded && (
        <button
          ref={closeRef}
          type="button"
          onClick={requestClose}
          className="absolute right-4 top-4 z-10 h-11 rounded-full border border-gold/60 bg-black/50 px-5 text-sm font-medium text-gold-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-light sm:right-6 sm:top-6"
        >
          Close
        </button>
      )}
    </div>,
    document.body,
  );
}
