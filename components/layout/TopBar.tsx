"use client";

import { useEffect, useRef, useState } from "react";
import { useLiquidGlass } from "@/components/ui/LiquidGlass";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "framer-motion";
import { LogoMark } from "@/components/brand/Logo";
import { LetsTalkButton } from "@/components/ui/Buttons";
import { nav, site } from "@/content/site";

function useActiveSection(ids: string[]) {
  const [active, setActive] = useState(ids[0]);
  useEffect(() => {
    const els = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => !!el);
    if (!els.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setActive(visible.target.id);
      },
      // a band in the upper-middle of the viewport decides the active section
      { rootMargin: "-35% 0px -55% 0px", threshold: [0, 0.25, 0.5, 1] },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [ids]);
  return active;
}

const sectionIds = nav.map((n) => n.href.slice(1));

export function TopBar({ status = site.status }: { status?: string }) {
  const { scrollY } = useScroll();
  const [compact, setCompact] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const active = useActiveSection(sectionIds);
  const navRef = useRef<HTMLElement>(null);
  const lg = useLiquidGlass(navRef);

  useMotionValueEvent(scrollY, "change", (y) => setCompact(y > 40));

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-3 sm:px-5 sm:pt-4">
      {lg.svg}
      <motion.nav
        aria-label="Main"
        initial={false}
        animate={{
          maxWidth: compact ? 1080 : 1240,
          paddingTop: compact ? 6 : 10,
          paddingBottom: compact ? 6 : 10,
        }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        ref={navRef}
        style={lg.style}
        className={`hairline glass ${lg.className} pointer-events-auto flex w-full items-center gap-3 rounded-full pl-3 pr-2 sm:pl-4`}
      >
        {/* Brand */}
        <a href="#home" className="group flex shrink-0 items-center gap-2.5 rounded-full pr-2" aria-label={`${site.name}, back to top`}>
          <span className="grid size-9 place-items-center rounded-full border border-white/10 bg-white/[0.05]">
            <LogoMark className="w-6" title="" />
          </span>
          <span className="text-foil foil-drift hidden font-display text-[0.95rem] font-semibold tracking-[0.06em] md:inline">
            {site.name}
          </span>
        </a>

        {/* Links */}
        <ul className="mx-auto hidden items-center gap-1 lg:flex">
          {nav.map((item) => {
            const isActive = active === item.href.slice(1);
            return (
              <li key={item.href} className="relative">
                <a
                  href={item.href}
                  aria-current={isActive ? "location" : undefined}
                  className={`relative z-10 flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm transition-colors duration-300 ${
                    isActive ? "text-cream" : "text-muted hover:text-cream"
                  }`}
                >
                  {isActive && <span aria-hidden className="size-1 rounded-full bg-gold" />}
                  {item.label}
                </a>
                {isActive && (
                  <motion.span
                    layoutId="nav-active"
                    aria-hidden
                    className="absolute inset-0 rounded-full border border-white/10 bg-white/[0.07] shadow-[inset_0_1px_0_rgb(255_255_255/0.12)]"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  />
                )}
              </li>
            );
          })}
        </ul>

        {/* Right side */}
        <div className="ml-auto flex items-center gap-2 lg:ml-0">
          <span className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5 font-mono text-[0.68rem] uppercase tracking-[0.14em] text-muted xl:flex">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-gold/60" />
              <span className="relative inline-flex size-2 rounded-full bg-gold" />
            </span>
            {status}
          </span>
          <LetsTalkButton size="sm" />
          <button
            type="button"
            className="grid size-10 place-items-center rounded-full border border-line text-cream lg:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMenuOpen((v) => !v)}
          >
            <span className="relative block h-3 w-4">
              <span className={`absolute left-0 top-0 h-px w-4 bg-current transition-transform duration-300 ${menuOpen ? "translate-y-1.5 rotate-45" : ""}`} />
              <span className={`absolute left-0 bottom-0 h-px w-4 bg-current transition-transform duration-300 ${menuOpen ? "-translate-y-1.5 -rotate-45" : ""}`} />
            </span>
          </button>
        </div>
      </motion.nav>

      {/* Mobile menu */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id="mobile-menu"
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="hairline glass pointer-events-auto absolute inset-x-3 top-[4.75rem] rounded-[1.5rem] p-3 sm:inset-x-5 lg:hidden"
          >
            <ul className="grid">
              {nav.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    className={`flex items-center justify-between rounded-2xl px-4 py-3.5 font-display text-xl ${
                      active === item.href.slice(1) ? "text-foil" : "text-cream"
                    }`}
                  >
                    {item.label}
                    <span aria-hidden className="text-sm text-muted">↘</span>
                  </a>
                </li>
              ))}
            </ul>
            <div className="mt-2 flex items-center gap-2 border-t border-line px-4 pt-4 pb-2 font-mono text-[0.7rem] uppercase tracking-[0.14em] text-muted">
              <span className="size-2 rounded-full bg-gold" /> {status}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
