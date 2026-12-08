import { QrCode } from "@/components/ui/QrCode";

// EU monogram paths, copied from components/brand/Logo.tsx (that file is "use client",
// so its constants can't be imported into a server component). Keep in sync.
const E_PATH = "M0 0H118V28H36V56H104V84H36V92Q36 112 56 112H150V140H48Q0 140 0 92Z";
const U_PATH = "M124 0H158V82A24 24 0 0 0 206 82Q206 24 240 0V82A58 58 0 0 1 124 82Z";
const LEAF_CUT = "M174 142Q236 126 236 2";

const MONOGRAM = (
  <>
    <defs>
      <mask id="qr-eu-cutE" maskUnits="userSpaceOnUse" x="-2" y="-2" width="244" height="144">
        <rect x="-2" y="-2" width="244" height="144" fill="#fff" />
        <path d={U_PATH} fill="#000" stroke="#000" strokeWidth="12" strokeLinejoin="round" />
      </mask>
      <mask id="qr-eu-cutU" maskUnits="userSpaceOnUse" x="-2" y="-2" width="244" height="144">
        <rect x="-2" y="-2" width="244" height="144" fill="#fff" />
        <path d={LEAF_CUT} fill="none" stroke="#000" strokeWidth="5" strokeLinecap="round" />
      </mask>
    </defs>
    <path d={E_PATH} fill="#000" mask="url(#qr-eu-cutE)" />
    <path d={U_PATH} fill="#000" mask="url(#qr-eu-cutU)" />
  </>
);

// Layout in container-width units (cqw): 8 pad + 84 QR + 8 pad = 100, perforation there, 22 for the label.
const PERF = "100cqw";
const R = "5cqw";

/** Cinema-stub ticket: black card, white QR tile, dashed perforation with real side notches. */
export function QrTicket({ value, className }: { value: string; className?: string }) {
  const mask = [
    `radial-gradient(circle ${R} at 0 ${PERF}, #0000 97%, #000)`,
    `radial-gradient(circle ${R} at 100% ${PERF}, #0000 97%, #000)`,
  ].join(",");
  return (
    <span className={`block ${className ?? ""}`} style={{ containerType: "inline-size" }}>
      <span
        className="relative block w-full bg-black text-white"
        style={{
          aspectRatio: "100 / 122",
          borderRadius: "7cqw",
          WebkitMask: mask,
          WebkitMaskComposite: "source-in",
          mask,
          maskComposite: "intersect",
        }}
      >
        <span
          className="absolute block overflow-hidden bg-white"
          style={{ left: "8cqw", top: "8cqw", width: "84cqw", height: "84cqw", borderRadius: "5cqw" }}
        >
          <QrCode
            value={value}
            logoNode={MONOGRAM}
            logoViewBox="-2 -2 244 144"
            paper="#ffffff"
            className="block h-full w-full"
          />
        </span>
        <span
          className="absolute block"
          style={{ left: "7cqw", right: "7cqw", top: PERF, borderTop: "0.7cqw dashed rgb(255 255 255 / 0.45)" }}
          aria-hidden
        />
        <span
          className="absolute inset-x-0 block text-center font-bold leading-none"
          style={{ top: PERF, height: "22cqw", display: "grid", placeItems: "center", fontSize: "9cqw" }}
        >
          Scan me!
        </span>
      </span>
    </span>
  );
}

/**
 * Small glossy gold-foil QR for the business card: dark modules and the EU monogram on a foil
 * gradient. The highlight follows `--shine` (set on the card), like the gold names.
 * Only spans/svg, so it can sit inside the card's <button>.
 */
export function QrGold({ value, className }: { value: string; className?: string }) {
  return (
    <span
      className={`relative block overflow-hidden rounded-[4%] ${className ?? ""}`}
      style={{
        backgroundImage: "linear-gradient(115deg, #8a6a2f, #d4a94f 22%, #b98d3c 38%, #fbe9b4 50%, #c99b45 62%, #d4a94f 78%, #8a6a2f)",
        backgroundSize: "260% 100%",
        backgroundPosition: "var(--shine, 50%) 50%",
        boxShadow: "0 1px 2px rgb(0 0 0 / 0.6)",
      }}
    >
      <QrCode value={value} logoNode={MONOGRAM} logoViewBox="-2 -2 244 144" paper="transparent" className="relative block w-full" />
      {/* gloss: a soft specular band over the modules too, so the whole tile reads as foil */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 block mix-blend-soft-light"
        style={{
          backgroundImage: "linear-gradient(115deg, transparent 30%, rgb(255 255 255 / 0.55) 50%, transparent 70%)",
          backgroundSize: "260% 100%",
          backgroundPosition: "var(--shine, 50%) 50%",
        }}
      />
    </span>
  );
}
