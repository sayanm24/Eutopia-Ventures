import QRCode from "qrcode";

/**
 * Crisp SVG QR code drawn from the module matrix (no canvas, no async).
 * `logo` (an SVG path in a 24×24 box) is drawn in the centre on a cream patch;
 * error correction goes to H (30%) so the covered modules are recovered.
 */
export function QrCode({ value, logo, className, paper = "#f4ecd8" }: { value: string; logo?: string; className?: string; paper?: string }) {
  const { modules } = QRCode.create(value, { errorCorrectionLevel: logo ? "H" : "M" });
  const n = modules.size;
  const quiet = 2;
  let d = "";
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (modules.get(y, x)) d += `M${x + quiet} ${y + quiet}h1v1h-1z`;
    }
  }
  const s = n + quiet * 2;
  // logo patch ≈ 24% of the code's width (~6% of its area), well inside H's budget
  const patch = Math.round(n * 0.24) | 1;
  const p0 = (s - patch) / 2;
  const icon = patch - 2;
  return (
    <svg viewBox={`0 0 ${s} ${s}`} shapeRendering="crispEdges" aria-hidden className={className}>
      <rect width={s} height={s} fill={paper} />
      <path d={d} fill="#0b0b0c" />
      {logo && (
        <>
          <rect x={p0} y={p0} width={patch} height={patch} rx={1} fill={paper} />
          <svg x={p0 + 1} y={p0 + 1} width={icon} height={icon} viewBox="0 0 24 24" shapeRendering="geometricPrecision">
            <path d={logo} fill="#0b0b0c" />
          </svg>
        </>
      )}
    </svg>
  );
}
