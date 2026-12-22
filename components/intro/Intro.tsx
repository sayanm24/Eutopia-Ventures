"use client";

import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { CardBack, CardFront, morseRows } from "@/components/ui/BusinessCard";
import { cardQrUrl, type Founder } from "@/content/site";
import { engrave } from "./engrave";
import { flyThrough } from "./fly-through";
import { endIntro, INTRO_SCRIPT, introActive, setIntro } from "./state";
import "./intro.css";

const PASSES = 8; // print-head passes over the logo (same number as --passes in intro.css)
const SHEETS = 7; // the card's thickness is a stack of flat sheets: side walls at 90° make Chrome drop the faces
const LINK_MS = 560; // how long the link shows before the site opens (follows --pace in intro.css)
const MAX_WAIT_MS = 8000; // on a slow connection, open the site after this even if it is still loading

const vars = (v: Record<`--${string}`, string | number>) => v as CSSProperties;
const wait = (ms: number) => new Promise<void>((done) => window.setTimeout(done, ms));
const pageReady = () =>
  Promise.race([
    wait(MAX_WAIT_MS),
    Promise.all([
      document.readyState === "complete" || new Promise((done) => window.addEventListener("load", done, { once: true })),
      document.fonts.ready,
    ]),
  ]);

type Step = "write" | "found" | "enter" | "leave" | "gone";

/**
 * Loading screen: our business card gets made in front of you, then its QR code is scanned and the site opens.
 * print head lays the logo → card flips → both phone numbers are keyed in Morse → the email is written →
 * the code is scanned (this part waits for the page to finish loading) → the camera flies through the code.
 *
 * Everything up to the moment the code is read is plain CSS (intro.css), so it runs from the first paint, before React loads.
 * Once per tab session; `/?intro` replays it. See state.ts.
 */
export function Intro({ founders, email }: { founders: Founder[]; email: string }) {
  // The server always sends the markup; CSS keeps it hidden unless INTRO_SCRIPT turned it on.
  const on = useSyncExternalStore(
    () => () => {},
    introActive,
    () => true,
  );
  const [step, setStep] = useState<Step>("write");
  const root = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stop = useRef<() => void>(() => {});

  const finish = useCallback(() => {
    endIntro();
    setStep("gone");
  }, []);

  const skip = useCallback(() => {
    stop.current();
    setIntro("open");
    setStep("leave");
    window.setTimeout(finish, 320);
  }, [finish]);

  useEffect(() => {
    const el = root.current;
    if (!el || !introActive()) return;
    setIntro("live");
    let alive = true;
    let cancelFlight = () => {};
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pace = Number(getComputedStyle(el).getPropertyValue("--pace")) || 1;

    const run = async () => {
      if (calm) {
        // a still card, then a fade
        await Promise.all([pageReady(), wait(1100)]);
        if (alive) skip();
        return;
      }
      const clock = el.getAnimations().find((a) => a instanceof CSSAnimation && a.animationName === "intro-clock");
      await Promise.all([pageReady(), clock?.finished.catch(() => {})]);
      if (!alive) return;
      setStep("found");
      await wait(LINK_MS * pace);
      const qr = el.querySelector(".card-qr > svg");
      if (!alive) return;
      if (!qr || !scene.current || !canvas.current) return skip();
      setStep("enter");
      cancelFlight = flyThrough({
        canvas: canvas.current,
        scene: scene.current,
        qr,
        value: cardQrUrl,
        pace,
        onCover: () => el.classList.add("is-open"),
        onOpen: () => setIntro("open"),
        onDone: finish,
      });
    };
    void run();

    const cancel = () => {
      alive = false;
      cancelFlight();
    };
    stop.current = cancel;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && skip();
    window.addEventListener("keydown", onKey);
    return () => {
      cancel();
      window.removeEventListener("keydown", onKey);
    };
  }, [finish, skip]);

  if (!on || step === "gone") return null;

  return (
    <>
      <script
        type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: INTRO_SCRIPT }}
      />
      <div ref={root} className="intro" data-step={step} role="status" aria-label="Loading EUTOPIA VENTURES">
        <canvas ref={canvas} className="intro-canvas" aria-hidden />

        <div ref={scene} className="intro-scene" aria-hidden>
          <span className="intro-glow" />
          <div className="intro-stage">
            <div className="intro-cam">
              <div className="intro-card">
                {Array.from({ length: SHEETS }, (_, i) => (
                  <span key={i} className="intro-sheet" style={vars({ "--z": i / (SHEETS - 1) - 0.5 })} />
                ))}
                <span className="biz-paper intro-face">
                  <CardFront />
                  <span className="intro-fresh">
                    <span>
                      <CardFront />
                    </span>
                  </span>
                  <span className="intro-gloss">
                    <span>
                      <CardFront />
                    </span>
                  </span>
                  {/* blank paper over the logo; each print pass slides one strip away */}
                  {Array.from({ length: PASSES }, (_, i) => (
                    <span key={i} className="intro-blank" style={vars({ "--i": i, "--dir": i % 2 ? -1 : 1 })}>
                      <i />
                    </span>
                  ))}
                  <span className="intro-heat">
                    <i />
                  </span>
                </span>
                <span className="biz-paper intro-face is-back">
                  <CardBack founders={founders} morse={KeyedMorse} />
                  <WrittenEmail text={email} />
                </span>
              </div>
              <span className="intro-gantry">
                <span className="intro-rail" />
                <span className="intro-head">
                  <i />
                </span>
              </span>
            </div>
          </div>
          <span className="intro-finder">
            <i />
            <i />
            <i />
            <i />
          </span>
          <span className="intro-beam" />
        </div>

        <p className="intro-link" aria-hidden>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3A4.5 4.5 0 0 0 13 4.6l-1 1M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1" />
          </svg>
          {new URL(cardQrUrl).host}
        </p>

        <button type="button" className="intro-skip" onClick={skip}>
          Skip
        </button>
      </div>
    </>
  );
}

/** A soft point of light: the tool that keys the Morse and writes the email. */
function Spark({ id, r }: { id: string; r: number }) {
  return (
    <radialGradient id={id} gradientUnits="userSpaceOnUse" cx="0" cy="0" r={r}>
      <stop offset="0" stopColor="#fffdf4" />
      <stop offset="0.14" stopColor="#fff1c9" />
      <stop offset="0.3" stopColor="#ffd98a" stopOpacity="0.5" />
      <stop offset="1" stopColor="#d4a94f" stopOpacity="0" />
    </radialGradient>
  );
}

const ROW_GAP = 6; // units of silence between the two rows

/** The card's Morse, keyed in mark by mark at Morse timing: every mark waits for its own unit (--u). */
function KeyedMorse({ code }: { code: string }) {
  const id = useId().replace(/:/g, "");
  if (!code) return null;
  const { rows, W } = morseRows(code);
  const lead = rows.map((_, y) => rows.slice(0, y).reduce((u, r) => u + r.width + ROW_GAP, 0));
  const units = lead[rows.length - 1] + rows[rows.length - 1].width;
  return (
    <svg viewBox={`0 0 ${W} 6.5`} className="intro-morse mt-[1.4cqw] w-full" style={vars({ "--units": units })}>
      <defs>
        <linearGradient id={`g${id}`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={W} y2="0">
          <stop offset="0" stopColor="#b98d3c" />
          <stop offset="0.5" stopColor="#f3d98e" />
          <stop offset="1" stopColor="#c99b45" />
        </linearGradient>
        <Spark id={`s${id}`} r={5} />
      </defs>
      <g fill={`url(#g${id})`}>
        {rows.flatMap((r, y) =>
          r.marks.map((m) => (
            <rect key={`${y}-${m.x}`} x={W - r.width + m.x} y={y * 4 + 0.5} width={m.w} height={1} rx={0.5} style={vars({ "--u": lead[y] + m.x })} />
          )),
        )}
      </g>
      {rows.map((r, y) => (
        <g key={y} transform={`translate(0 ${y * 4 + 1})`}>
          <circle r={5} fill={`url(#s${id})`} style={vars({ "--u": lead[y], "--n": r.width, "--from": `${W - r.width}px`, "--to": `${W}px` })} />
        </g>
      ))}
    </svg>
  );
}

/** The email in one-line letters, written stroke by stroke with the light at the tip. */
function WrittenEmail({ text }: { text: string }) {
  const id = useId().replace(/:/g, "");
  const { width, height, strokes, journey } = engrave(text);
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="intro-email">
      <defs>
        <linearGradient id={`g${id}`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={width} y2="0">
          <stop offset="0" stopColor="#dcb25a" />
          <stop offset="0.45" stopColor="#fbe9b4" />
          <stop offset="1" stopColor="#dcb25a" />
        </linearGradient>
        <Spark id={`s${id}`} r={150} />
      </defs>
      <g fill="none" stroke={`url(#g${id})`} strokeWidth="13.5" strokeLinecap="round" strokeLinejoin="round">
        {strokes.map((s) => (
          <path key={s.at} d={s.d} pathLength={1} style={vars({ "--at": s.at, "--len": s.len })} />
        ))}
      </g>
      <circle r={150} fill={`url(#s${id})`} style={{ offsetPath: `path("${journey}")` }} />
    </svg>
  );
}
