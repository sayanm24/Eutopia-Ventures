import QRCode from "qrcode";

/** Module grid of a code, in units that include the quiet zone. Also drives the loading screen's fly-through. */
export function qrGrid(value: string, hasLogo: boolean) {
  const { modules } = QRCode.create(value, { errorCorrectionLevel: hasLogo ? "H" : "M" });
  const n = modules.size;
  const quiet = 2;
  const s = n + quiet * 2;
  // logo patch ≈ 24% of the code's width (~6% of its area), well inside H's budget
  const patch = Math.round(n * 0.24) | 1;
  const p0 = (s - patch) / 2;
  // Modules under the patch are left out, so the patch can be see-through (paper="transparent", e.g. on gold foil).
  const underPatch = (x: number, y: number) => hasLogo && x + 1 > p0 && x < p0 + patch && y + 1 > p0 && y < p0 + patch;
  const dark = (x: number, y: number) => {
    const [c, r] = [x - quiet, y - quiet];
    return c >= 0 && r >= 0 && c < n && r < n && !!modules.get(r, c) && !underPatch(x, y);
  };
  return { s, patch, p0, dark };
}

/**
 * Crisp SVG QR code drawn from the module matrix (no canvas, no async).
 * `logo` (an SVG path in a 24×24 box) is drawn in the centre on a cream patch;
 * error correction goes to H (30%) so the covered modules are recovered.
 */
export function QrCode({
  value,
  logo,
  logoNode,
  logoViewBox = "0 0 24 24",
  className,
  paper = "#f4ecd8",
}: {
  value: string;
  logo?: string;
  /** Custom logo artwork (drawn in `logoViewBox`, black on the patch); overrides `logo`. */
  logoNode?: React.ReactNode;
  logoViewBox?: string;
  className?: string;
  paper?: string;
}) {
  const hasLogo = !!(logo || logoNode);
  const { s, patch, p0, dark } = qrGrid(value, hasLogo);
  const icon = patch - 2;
  let d = "";
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) if (dark(x, y)) d += `M${x} ${y}h1v1h-1z`;
  const solid = paper !== "transparent";
  return (
    <svg viewBox={`0 0 ${s} ${s}`} shapeRendering="crispEdges" aria-hidden className={className}>
      {solid && <rect width={s} height={s} fill={paper} />}
      <path d={d} fill="#0b0b0c" />
      {hasLogo && (
        <>
          {solid && <rect x={p0} y={p0} width={patch} height={patch} rx={1} fill={paper} />}
          <svg x={p0 + 1} y={p0 + 1} width={icon} height={icon} viewBox={logoViewBox} shapeRendering="geometricPrecision">
            {logoNode ?? <path d={logo} fill="#0b0b0c" />}
          </svg>
        </>
      )}
    </svg>
  );
}
