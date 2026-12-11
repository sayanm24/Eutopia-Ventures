"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useSpring, useTransform, useVelocity } from "framer-motion";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { LogoMark } from "@/components/brand/Logo";
import { useBooking } from "@/components/booking/BookingContext";
import { LetsTalkButton } from "@/components/ui/Buttons";
import { HiddenTag } from "@/components/ui/HiddenTag";
import { site, type NavIcon, type NavItem } from "@/content/site";
import { sideDent } from "./edge";

const RAIL = 72; // collapsed width (px)
const FULL = 300; // widest point of the open panel (px)
const R = 22; // corner radius
const BUMP = 48; // spare width to the right of the panel (px)
const MID = 0.485; // resting height of the dent, as a fraction of the panel
const DENT_RAIL = 10; // deepest dent on the 72px rail: stops short of the icons (right edge ~54px)
const DENT_OPEN = 28; // deepest dent when open: stops short of the menu rows (right edge ~258px)
/** Home-page cards that stand in for another page's nav item (card id -> nav href). */
const HUBS: Record<string, string> = { "experiences-spotlight": "/experiences", "studio-card": "/studio" };

/* Open state lives outside React so it survives the page swap (each page renders its own Sidebar). */
type State = { open: boolean; group: string | null; pinned: boolean };
const CLOSED: State = { open: false, group: null, pinned: false };
let state = CLOSED;
const subs = new Set<() => void>();
const setState = (next: Partial<State>) => {
  state = { ...state, ...next };
  subs.forEach((f) => f());
};
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => void subs.delete(f);
};

const ICONS: Record<NavIcon, string> = {
  home: "M4 11l8-7 8 7v8a1 1 0 01-1 1h-4v-6H9v6H5a1 1 0 01-1-1z",
  works: "M12 3l9 5-9 5-9-5zM3 12.5l9 5 9-5M3 17l9 5 9-5",
  experiences: "M4 7h16v3a2 2 0 000 4v3H4v-3a2 2 0 000-4zM14 7v2M14 11v2M14 15v2",
  studio: "M4 20l1-4L16 5l3 3L8 19zM13.5 7.5l3 3M14 20h6",
  join: "M10 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM3 20c.6-3.6 3.4-6 7-6 1.4 0 2.7.4 3.8 1M18 14v6M15 17h6",
  about: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 11v5M12 7.8v.2",
  founders: "M8.5 11a3 3 0 100-6 3 3 0 000 6zM16.5 11.5a2.5 2.5 0 100-5M2.5 19c.5-3.2 2.8-5 6-5s5.5 1.8 6 5M17 14.2c2.5.3 4 2 4.5 4.8",
  faq: "M4 5h16v11h-8l-4 4v-4H4zM10 9a2 2 0 113 1.7c-.7.4-1 .7-1 1.3M12 13.9v.1",
  contact: "M3 6h18v12H3zM3.5 6.5L12 13l8.5-6.5",
};

const Icon = ({ d, className = "size-[1.15rem]" }: { d: string; className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={d} />
  </svg>
);

/** Glass outline: rounded left side, straight right edge; a negative `amp` dents it inward at the pointer's height. */
function dentAt(h: number, fy: number) {
  const s = h * 0.17; // half-height of the bump
  return { s, cy: Math.max(R + s, Math.min(h - R - s, h * fy)) };
}

function outline(p: number, h: number, amp: number, fy: number) {
  const W = RAIL + (FULL - RAIL) * p;
  const i = 0.75; // keeps the 1.5px stroke inside the box
  const { s, cy } = dentAt(h, fy);
  const x = W - i;
  return (
    `M${R} ${i}H${W - R}Q${x} ${i} ${x} ${R}V${cy - s}` +
    `C${x} ${cy - 0.45 * s} ${x + amp} ${cy - 0.45 * s} ${x + amp} ${cy}` +
    `C${x + amp} ${cy + 0.45 * s} ${x} ${cy + 0.45 * s} ${x} ${cy + s}` +
    `V${h - R}Q${x} ${h - i} ${W - R} ${h - i}H${R}Q${i} ${h - i} ${i} ${h - R}V${R}Q${i} ${i} ${R} ${i}Z`
  );
}

const pathOf = (href: string) => href.split("#")[0] || "/";
const hashOf = (href: string) => href.split("#")[1] ?? null;

/** Id of the section crossing a line near the top of the viewport. */
function useActiveSection(ids: string[]) {
  const [active, setActive] = useState("home");
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.filter((e) => e.isIntersecting).at(-1);
        if (hit) setActive(hit.target.id);
      },
      { rootMargin: "-18% 0px -81% 0px" },
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, [ids]);
  return active;
}

export function Sidebar({ nav, status }: { nav: NavItem[]; status: string | null }) {
  const { open, group } = useSyncExternalStore(subscribe, () => state, () => CLOSED);
  const booking = useBooking();
  const reduced = useReducedMotion();
  const page = usePathname().replace(/^\/preview/, "") || "/";

  // ---------- active item ----------
  const ids = useMemo(() => {
    const here = nav.flatMap((n) => [n, ...(n.children ?? [])]).filter((n) => pathOf(n.href) === page);
    const hrefs = new Set(nav.map((n) => n.href));
    const hubs = page === "/" ? Object.keys(HUBS).filter((id) => hrefs.has(HUBS[id])) : [];
    return ["home", ...hubs, ...here.flatMap((n) => hashOf(n.href) ?? [])];
  }, [nav, page]);
  const section = useActiveSection(ids);
  // A hub card lights its page's item (the parent, not a child, so its group stays folded).
  const activeHref = section === "home" ? page : page === "/" && HUBS[section] ? HUBS[section] : `${page}#${section}`;
  const pageGroup = nav.find((n) => n.children?.length && n.href === page)?.href ?? null;

  // ---------- shape ----------
  const panel = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const [h, setH] = useState(0);
  const p = useMotionValue(open ? 1 : 0);
  const v = useVelocity(p);
  const fyTarget = useMotionValue(MID);
  const fy = useSpring(fyTarget, { stiffness: 120, damping: 16, mass: 1 });
  const ampTarget = useMotionValue(0); // dent strength, 0..1
  const amp = useSpring(ampTarget, { stiffness: 210, damping: 11, mass: 1 });
  const depthOf = () => {
    const max = DENT_RAIL + (DENT_OPEN - DENT_RAIL) * Math.max(0, Math.min(1, p.get()));
    const depth = amp.get() * max + Math.min(12, Math.abs(v.get()) * 6);
    return Math.max(0, Math.min(max, depth)); // inward only and never past the buttons
  };
  // Clip and rim both draw this one path, so they cannot part.
  const d = useTransform(() => outline(p.get(), h || 800, -depthOf(), fy.get()));

  // Share the dent with the main screen, whose left edge bulges into it (components/layout/ScreenEdge.tsx).
  useEffect(() => {
    const push = () => {
      const top = panel.current?.getBoundingClientRect().top ?? 0;
      const g = dentAt(h || 800, fy.get());
      sideDent.y.set(top + g.cy);
      sideDent.s.set(g.s);
      sideDent.depth.set(depthOf());
    };
    push();
    const offs = [p, v, amp, fy].map((m) => m.on("change", push));
    return () => {
      offs.forEach((off) => off());
      sideDent.depth.set(0);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- motion values are stable; only h changes the geometry
  }, [h]);
  const lastMove = useRef<{ y: number; t: number } | null>(null);
  const rest = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(rest.current), []);

  // Push the page aside on desktop while open; the flag outlives this component, so only clear it if still closed.
  useEffect(() => {
    document.documentElement.toggleAttribute("data-side-open", open);
    return () => {
      if (!state.open) document.documentElement.removeAttribute("data-side-open");
    };
  }, [open]);
  const clip = useTransform(() => `path("${d.get()}")`);

  useEffect(() => {
    const el = panel.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setH(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (reduced) {
      p.set(open ? 1 : 0);
      return;
    }
    const a = animate(p, open ? 1 : 0, { type: "spring", stiffness: 190, damping: 23, mass: 0.9 });
    return () => a.stop();
  }, [open, p, reduced]);

  // ---------- open / close ----------
  const show = useCallback((g: string | null, pinned = true) => setState({ open: true, group: g, pinned }), []);
  const hide = useCallback(() => setState({ open: false, group: null, pinned: false }), []);

  // Hover / keyboard focus on the rail (desktop pointers only) opens the panel; leaving closes it unless pinned.
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const hovering = useRef(false);
  const focusIn = useRef(false);
  const desktop = () => window.matchMedia("(min-width: 1024px)").matches;
  const later = (fn: () => void, ms: number) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(fn, ms);
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  const wantOpen = () =>
    later(() => {
      if (!state.open) show(pageGroup, false);
    }, 120);
  const wantClose = () =>
    later(() => {
      if (!hovering.current && !focusIn.current && !state.pinned) hide();
    }, 250);
  const hoverProps = {
    onPointerEnter: (e: React.PointerEvent) => {
      if (e.pointerType !== "mouse" || !desktop()) return;
      hovering.current = true;
      wantOpen();
    },
    onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
      if (e.pointerType !== "mouse" || reduced) return;
      const r = e.currentTarget.getBoundingClientRect();
      if (r.height) fyTarget.set((e.clientY - r.top) / r.height);
      const now = performance.now();
      const last = lastMove.current;
      const speed = last ? Math.abs(e.clientY - last.y) / Math.max(1, now - last.t) : 0;
      lastMove.current = { y: e.clientY, t: now };
      ampTarget.set(Math.min(1, 0.4 + speed));
      clearTimeout(rest.current);
      rest.current = setTimeout(() => ampTarget.set(0.4), 140);
    },
    onPointerLeave: (e: React.PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      hovering.current = false;
      clearTimeout(rest.current);
      lastMove.current = null;
      ampTarget.set(0);
      fyTarget.set(MID);
      if (state.open) wantClose();
      else clearTimeout(timer.current);
    },
    onFocus: (e: React.FocusEvent) => {
      if (!desktop() || !(e.target as HTMLElement).matches(":focus-visible")) return;
      focusIn.current = true;
      wantOpen();
    },
    onBlur: (e: React.FocusEvent) => {
      if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
      focusIn.current = false;
      if (state.open) wantClose();
    },
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      hide();
      toggleRef.current?.focus();
    };
    const onDown = (e: PointerEvent) => {
      if (!panel.current?.contains(e.target as Node)) hide();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [open, hide]);

  // Phones/tablets (overlay drawer, no hover): let the highlight land, then fold away.
  // Desktop: a click keeps the panel open; it closes when the mouse leaves (wantClose).
  const hideSoon = () => {
    if (!desktop()) setTimeout(hide, 380);
  };

  // A route change mounts this Sidebar already open; if the mouse is no longer over it, close as on leave.
  useEffect(() => {
    if (!state.open || state.pinned || !desktop()) return;
    hovering.current = !!panel.current?.matches(":hover");
    if (!hovering.current) wantClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount only
  }, []);

  // Tooltips sit outside the panel, because the panel is clipped to its glass shape.
  const [tip, setTip] = useState<{ label: string; y: number } | null>(null);
  const tipFor = (label: string) => {
    const on = (e: React.SyntheticEvent<HTMLElement>) => {
      const r = e.currentTarget.getBoundingClientRect();
      setTip({ label, y: r.top + r.height / 2 });
    };
    return { onPointerEnter: on, onFocus: on, onPointerLeave: () => setTip(null), onBlur: () => setTip(null) };
  };

  const fade = (i: number) => ({
    className: `transition-[opacity,translate] duration-300 ease-silk ${open ? "opacity-100" : "-translate-x-2 opacity-0"}`,
    style: { transitionDelay: open ? `${80 + i * 22}ms` : "0ms" },
  });

  /** Same-page targets use a plain anchor (smooth scroll); other pages use the router. */
  const link = (href: string) => (pathOf(href) === page ? { as: "a" as const, href: `#${hashOf(href) ?? "home"}` } : { as: Link, href });

  const pill = (
    <motion.span
      layoutId="side-active"
      aria-hidden
      style={{ borderRadius: 13 }}
      transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 36 }}
      className="absolute inset-0 -z-10 border border-gold/35 bg-linear-to-r from-gold/25 to-gold/[0.06] shadow-[inset_0_1px_0_rgb(255_244_214/0.25)]"
    />
  );

  return (
    <>
      {/* Phones and tablets: two floating controls instead of the rail */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-40 flex items-center justify-between px-3 pt-3 sm:px-5 sm:pt-4 lg:hidden">
        <button
          type="button"
          onClick={() => show(pageGroup)}
          aria-label="Open menu"
          aria-expanded={open}
          aria-controls="site-sidebar"
          className="hairline glass pointer-events-auto flex h-12 items-center gap-3 rounded-2xl bg-ink/50 px-3.5 text-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
        >
          <LogoMark className="w-7" title="" />
          <span aria-hidden className="grid gap-1.5">
            <span className="h-px w-4 bg-current" />
            <span className="h-px w-2.5 bg-current" />
          </span>
        </button>
        <LetsTalkButton size="sm" className="pointer-events-auto bg-ink/80 backdrop-blur-md" />
      </div>

      <div
        aria-hidden
        className={`fixed inset-0 z-40 bg-ink/60 transition-opacity duration-400 lg:hidden ${open ? "opacity-100" : "pointer-events-none opacity-0"}`}
      />

      <div
        className={`fixed inset-y-3 left-3 z-50 transition-[translate,visibility] duration-500 ease-silk lg:inset-y-4 lg:left-4 ${
          open ? "" : "max-lg:invisible max-lg:-translate-x-[115%]"
        } pointer-events-none`}
        style={{ width: FULL + BUMP }}
      >
        <motion.nav
          id="site-sidebar"
          ref={panel}
          aria-label="Main"
          {...hoverProps}
          style={{ clipPath: h ? clip : `inset(0 ${FULL + BUMP - RAIL}px 0 0 round ${R}px)` }}
          className="side-glass pointer-events-auto flex h-full w-full flex-col pt-3 pb-3"
        >
          {/* Fold button: centred on the rail, slides to the right edge when open */}
          {/* Collapses when open so the button lands level with the brand row */}
          <div className={`relative shrink-0 transition-[height] duration-500 ease-silk ${open ? "h-0" : "h-11"}`}>
            <button
              ref={toggleRef}
              type="button"
              onClick={() => {
                setTip(null);
                if (open && state.pinned) hide();
                else show(pageGroup, true); // opened by hover: the click pins it
              }}
              {...(open ? {} : tipFor("Expand"))}
              aria-label={open ? "Collapse menu" : "Expand menu"}
              aria-expanded={open}
              aria-controls="site-sidebar"
              className="absolute top-0.5 left-4 z-10 grid size-10 place-items-center rounded-xl border border-white/10 bg-white/[0.06] text-cream transition-[translate,background-color] duration-500 ease-silk [--by:19px] short:[--by:15px] hover:bg-white/[0.12] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gold"
              style={{ translate: open ? `${FULL - 90}px var(--by)` : "0 0" }}
            >
              <Icon d="M5 5v14M9 12h11M15.5 7.5L20 12l-4.5 4.5" className={`size-4 transition-[rotate] duration-500 ease-silk ${open ? "rotate-180" : ""}`} />
            </button>
          </div>
          <span aria-hidden className={`mx-4 mt-2 h-px shrink-0 bg-white/10 transition-opacity duration-300 ${open ? "opacity-0" : ""}`} />

          {/* Brand */}
          <NavLink {...link("/")} onClick={hideSoon} className="group flex h-16 shrink-0 items-center gap-3 pl-3 short:h-14 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-gold" aria-label={`${site.name}, home`}>
            <span className="relative grid size-12 shrink-0 place-items-center rounded-full border border-gold/40 bg-ink/80">
              <LogoMark className="w-7" title="" />
              {status !== null && <span aria-hidden className="absolute right-0 bottom-0 size-3 rounded-full border-2 border-ink bg-gold-light" />}
            </span>
            <span {...fade(1)} aria-hidden>
              <span className="block text-[0.95rem] font-medium whitespace-nowrap text-cream">{site.name}</span>
              <span className="block text-xs whitespace-nowrap text-cream/65">{status ?? site.location}</span>
            </span>
          </NavLink>

          {/* Menu */}
          <motion.div layoutScroll className="side-scroll min-h-0 flex-1 overflow-x-hidden overflow-y-auto py-1">
            <ul className="grid gap-0.5 short:gap-0">
              {nav.map((item, i) => {
                const kids = item.children?.length ? item.children : null;
                const expanded = open && !!kids && group === item.href;
                const inside = item.href === activeHref || (!!kids && (page === item.href || kids.some((k) => k.href === activeHref)));
                const onChild = expanded && !!kids?.some((k) => k.href === activeHref);
                const lit = inside && !onChild;
                return (
                  <li key={item.href}>
                    <div className={`relative isolate ml-3 flex h-[2.65rem] short:h-[2.3rem] items-center transition-[width] duration-400 ease-silk ${open ? "w-[15.4rem]" : "w-12"}`}>
                      {lit && pill}
                      <NavLink
                        {...link(item.href)}
                        {...(open ? {} : tipFor(item.label))}
                        aria-label={item.label}
                        aria-current={lit ? (hashOf(item.href) ? "location" : "page") : undefined}
                        onClick={(e: React.MouseEvent) => {
                          setTip(null);
                          if (!kids) {
                            hideSoon();
                          } else if (!open) {
                            e.preventDefault(); // on the rail, a folder opens first
                            show(item.href);
                          } else {
                            setState({ group: item.href });
                          }
                        }}
                        className={`group flex h-full min-w-0 flex-1 items-center gap-3 rounded-[13px] pl-1.5 text-[0.95rem] transition-colors duration-300 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gold ${
                          inside ? "text-cream" : "text-cream/75 hover:text-cream"
                        }`}
                      >
                        <span
                          className={`grid size-9 shrink-0 place-items-center rounded-[10px] border transition-colors duration-300 ${
                            inside ? "bg-foil border-transparent text-ink" : "border-white/[0.08] bg-white/[0.05] group-hover:border-gold/40 group-hover:text-gold-light"
                          }`}
                        >
                          {item.icon && <Icon d={ICONS[item.icon]} />}
                        </span>
                        <span className={`flex items-center gap-2 whitespace-nowrap ${fade(i + 2).className}`} style={fade(i + 2).style}>
                          {item.label}
                          {item.hidden && <HiddenTag inline label="Hidden" />}
                        </span>
                      </NavLink>
                      {kids && open && (
                        <button
                          type="button"
                          onClick={() => setState({ group: expanded ? null : item.href })}
                          aria-expanded={expanded}
                          aria-label={`${expanded ? "Hide" : "Show"} ${item.label} menu`}
                          className="grid size-10 shrink-0 place-items-center rounded-[13px] text-cream/60 transition-colors hover:text-cream focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gold"
                        >
                          <Icon d="M9 6l6 6-6 6" className={`size-4 transition-[rotate] duration-400 ease-silk ${expanded ? "rotate-90" : ""}`} />
                        </button>
                      )}
                    </div>

                    <AnimatePresence initial={false}>
                      {expanded && (
                        <motion.ul
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
                          className="overflow-hidden"
                        >
                          {kids.map((k, n) => {
                            const on = k.href === activeHref;
                            return (
                              <li key={k.href} className="relative h-9 pl-[3.7rem]">
                                {/* tree branch from the parent icon */}
                                <svg aria-hidden viewBox="0 0 24 36" className="absolute top-0 left-9 h-9 w-6 overflow-visible" fill="none" stroke="rgb(237 230 214 / 0.28)">
                                  <path d={`M0.5 0V10Q0.5 18 9 18H14${n < kids.length - 1 ? "M0.5 10V36" : ""}`} />
                                  <circle cx="16" cy="18" r={on ? 3 : 2} fill={on ? "#f3d98e" : "#9c9488"} stroke="none" />
                                </svg>
                                <NavLink
                                  {...link(k.href)}
                                  onClick={hideSoon}
                                  aria-current={on ? "location" : undefined}
                                  className={`relative isolate flex h-9 w-[12.2rem] items-center gap-2 rounded-[13px] px-3.5 text-sm transition-colors duration-300 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gold ${
                                    on ? "text-cream" : "text-cream/65 hover:text-cream"
                                  }`}
                                >
                                  {on && pill}
                                  {k.label}
                                  {k.hidden && <HiddenTag inline label="Hidden" />}
                                </NavLink>
                              </li>
                            );
                          })}
                        </motion.ul>
                      )}
                    </AnimatePresence>
                  </li>
                );
              })}
            </ul>
          </motion.div>

          {/* Call to action, like a small card clipped to the foot of the panel */}
          <span aria-hidden className="mx-4 mb-3 h-px short:mb-2 shrink-0 bg-white/10" />
          <button
            type="button"
            onClick={() => {
              setTip(null);
              hide();
              booking.open();
            }}
            {...(open ? {} : tipFor("Let's talk"))}
            aria-label="Let's talk: book a call"
            className={`sheen ml-3 flex h-16 shrink-0 short:h-12 items-center rounded-2xl border border-gold/40 bg-ink/85 text-left transition-[width,border-color] duration-500 ease-silk hover:border-gold-light focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gold ${
              open ? "w-[15.9rem]" : "w-12"
            }`}
          >
            <span className="grid w-[2.875rem] shrink-0 place-items-center text-gold-light">
              <Icon d="M5 4h4l1.5 5-2.5 1.5a11 11 0 005.5 5.5L15 13.5l5 1.5v4a1 1 0 01-1 1A16 16 0 014 5a1 1 0 011-1z" className="size-5" />
            </span>
            <span className={`whitespace-nowrap ${fade(6).className}`} style={fade(6).style} aria-hidden>
              <span className="text-foil block font-display text-lg leading-tight font-semibold">Let’s talk</span>
              <span className="block text-xs text-cream/65">Book a free 30-min call</span>
            </span>
          </button>
        </motion.nav>

        {/* Lit rim, drawn on the same outline as the clip */}
        {h > 0 && (
          <svg aria-hidden className="pointer-events-none absolute inset-0 overflow-visible" width={FULL + BUMP} height={h} fill="none">
            <defs>
              <linearGradient id="side-rim" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#f3d98e" stopOpacity="0.75" />
                <stop offset="0.35" stopColor="#fff" stopOpacity="0.22" />
                <stop offset="0.65" stopColor="#d4a94f" stopOpacity="0.3" />
                <stop offset="1" stopColor="#f3d98e" stopOpacity="0.8" />
              </linearGradient>
            </defs>
            <motion.path d={d} stroke="url(#side-rim)" strokeWidth="1.5" />
          </svg>
        )}
      </div>

      <AnimatePresence>
        {tip && !open && (
          <motion.span
            key="tip"
            aria-hidden
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -4 }}
            transition={{ duration: 0.18 }}
            style={{ top: tip.y - 16 }}
            className="pointer-events-none fixed left-[6.4rem] z-50 hidden h-8 items-center rounded-lg border border-white/10 bg-surface-2 px-3 text-sm whitespace-nowrap text-cream shadow-xl lg:flex"
          >
            {tip.label}
          </motion.span>
        )}
      </AnimatePresence>
    </>
  );
}

/** Anchor or router link, chosen per target by `link()`. */
function NavLink({ as: As, ...rest }: { as: "a" | typeof Link; href: string } & Omit<React.ComponentProps<"a">, "href">) {
  return <As {...rest} />;
}
