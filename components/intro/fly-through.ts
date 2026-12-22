import { E_PATH, LEAF_CUT, U_PATH } from "@/components/brand/Logo";
import { qrGrid } from "@/components/ui/QrCode";

const MS = 1050;
const FOCAL = 1400; // px, the camera's focal length
const THICK = 0.6; // plate thickness, in QR modules
const DOOR = 5.5; // centre of the solid square inside the top-left corner mark
const DOOR_HALF = 1.5;
const VOID = "#070707";
const PAPER = "#121211";
const INK = "#0b0b0c";

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => {
  const t = clamp(v);
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

type Edge = [x1: number, y1: number, x2: number, y2: number];

/** Outline of the dark modules, as merged straight edges, sorted by which way the hole's wall faces. */
function wallsOf(s: number, dark: (x: number, y: number) => boolean) {
  const down: Edge[] = [];
  const up: Edge[] = [];
  const right: Edge[] = [];
  const left: Edge[] = [];
  const run = (into: Edge[], hit: (i: number) => boolean, edge: (a: number, b: number) => Edge) => {
    let from = -1;
    for (let i = 0; i <= s; i++) {
      const on = i < s && hit(i);
      if (on && from < 0) from = i;
      if (!on && from >= 0) {
        into.push(edge(from, i));
        from = -1;
      }
    }
  };
  for (let k = 0; k <= s; k++) {
    run(down, (x) => dark(x, k) && !dark(x, k - 1), (a, b) => [a, k, b, k]);
    run(up, (x) => dark(x, k - 1) && !dark(x, k), (a, b) => [a, k, b, k]);
    run(right, (y) => dark(k, y) && !dark(k - 1, y), (a, b) => [k, a, k, b]);
    run(left, (y) => dark(k - 1, y) && !dark(k, y), (a, b) => [k, a, k, b]);
  }
  return [
    { edges: down, fill: "#4a3513" },
    { edges: up, fill: "#e8c878" },
    { edges: right, fill: "#b98d3c" },
    { edges: left, fill: "#8a6a2f" },
  ];
}

/** The monogram as black print, cut the same way as the SVG logo. */
function monogram() {
  const c = document.createElement("canvas");
  c.width = 732;
  c.height = 432;
  const g = c.getContext("2d");
  if (!g) return c;
  const [e, u] = [new Path2D(E_PATH), new Path2D(U_PATH)];
  g.setTransform(3, 0, 0, 3, 6, 6);
  g.fillStyle = g.strokeStyle = INK;
  g.lineJoin = "round";
  g.lineCap = "round";
  g.fill(e);
  g.globalCompositeOperation = "destination-out";
  g.lineWidth = 12;
  g.stroke(u);
  g.fill(u);
  const leaf = document.createElement("canvas");
  leaf.width = c.width;
  leaf.height = c.height;
  const l = leaf.getContext("2d");
  if (!l) return c;
  l.setTransform(3, 0, 0, 3, 6, 6);
  l.fillStyle = INK;
  l.fill(u);
  l.globalCompositeOperation = "destination-out";
  l.lineWidth = 5;
  l.lineCap = "round";
  l.stroke(new Path2D(LEAF_CUT));
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = "source-over";
  g.drawImage(leaf, 0, 0);
  return c;
}

/**
 * Flies the camera through the card's QR code into the page behind it.
 * The code becomes a gold plate whose dark modules are holes with real depth, and the way through
 * is the solid square of the top-left corner mark. `scene` (the card in the DOM) must be facing the
 * camera; it grows in step with the canvas and fades, so the swap can't be seen. Returns a cancel function.
 */
export function flyThrough({
  canvas,
  scene,
  qr,
  value,
  pace,
  onCover,
  onOpen,
  onDone,
}: {
  canvas: HTMLCanvasElement;
  scene: HTMLElement;
  qr: Element;
  value: string;
  pace: number;
  /** The canvas now paints everything: the overlay's own background can go. */
  onCover: () => void;
  /** The site is becoming visible. */
  onOpen: () => void;
  onDone: () => void;
}) {
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    onOpen();
    onDone();
    return () => {};
  }

  // the canvas's own box, not the window: on Windows they differ by the scrollbar
  const vw = canvas.clientWidth;
  const vh = canvas.clientHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, vw * vh > 2_200_000 ? 1.25 : 2);
  canvas.width = Math.round(vw * dpr);
  canvas.height = Math.round(vh * dpr);

  const grid = qrGrid(value, true);
  const walls = wallsOf(grid.s, grid.dark);
  const print = monogram();
  const rims = new Path2D();
  for (const { edges } of walls)
    for (const [x1, y1, x2, y2] of edges) {
      rims.moveTo(x1, y1);
      rims.lineTo(x2, y2);
    }
  const plate = new Path2D();
  plate.roundRect(0, 0, grid.s, grid.s, grid.s * 0.04);
  for (let y = 0; y < grid.s; y++) for (let x = 0; x < grid.s; x++) if (grid.dark(x, y)) plate.rect(x, y, 1, 1);

  const box = qr.getBoundingClientRect();
  const s0 = box.width / grid.s;
  const start = { x: box.left + DOOR * s0, y: box.top + DOOR * s0 };
  const eye = { x: vw / 2, y: vh / 2 };
  // stop once even the far rim of the door is outside the window
  const rim = (Math.max(vw, vh) / 2 / DOOR_HALF) * 1.04;
  const focal = Math.max(FOCAL, vw);
  const s1 = rim / (1 - (THICK * rim) / focal);

  const draw = (p: number) => {
    const s = Math.exp(mix(Math.log(s0), Math.log(s1), 0.22 * p + 0.78 * p ** 2.1));
    const centre = smooth(p * 1.15);
    const door = { x: mix(start.x, eye.x, centre), y: mix(start.y, eye.y, centre) };
    const ox = door.x - DOOR * s;
    const oy = door.y - DOOR * s;
    const size = grid.s * s;
    const holes = smooth(p / 0.34);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = VOID;
    ctx.fillRect(0, 0, vw, vh);
    // the card around the code: 14.28% of its width is the code, which ends 6% from the right and 5.14% from the bottom
    const glow = ctx.createRadialGradient(ox + size / 2, oy + size / 2, size * 0.4, ox + size / 2, oy + size / 2, size * 1.3);
    glow.addColorStop(0, "#2b2213");
    glow.addColorStop(1, PAPER);
    ctx.fillStyle = glow;
    ctx.fillRect(ox - size * 5.583, oy - size * 2.64, size * 7.003, size * 4.002);

    ctx.clearRect(ox + size * 0.012, oy + size * 0.012, size * 0.976, size * 0.976);
    if (holes < 1) {
      ctx.globalAlpha = 1 - holes;
      ctx.fillStyle = INK;
      ctx.fillRect(ox, oy, size, size);
    }

    // walls: front edge → the same edge at the back of the plate, pulled toward the eye
    const back = 1 / (1 + (THICK * s) / focal);
    const px = (m: number) => ox + m * s;
    const py = (m: number) => oy + m * s;
    const bx = (v: number) => eye.x + (v - eye.x) * back;
    const by = (v: number) => eye.y + (v - eye.y) * back;
    ctx.globalAlpha = holes;
    for (const { edges, fill } of walls) {
      ctx.beginPath();
      for (const [x1, y1, x2, y2] of edges) {
        const [ax, ay, cx, cy] = [px(x1), py(y1), px(x2), py(y2)];
        if (Math.max(ax, cx) < 0 || Math.min(ax, cx) > vw || Math.max(ay, cy) < 0 || Math.min(ay, cy) > vh) continue;
        ctx.moveTo(ax, ay);
        ctx.lineTo(cx, cy);
        ctx.lineTo(bx(cx), by(cy));
        ctx.lineTo(bx(ax), by(ay));
        ctx.closePath();
      }
      ctx.fillStyle = fill;
      ctx.fill();
    }

    // the gold face
    ctx.globalAlpha = 1;
    ctx.setTransform(s * dpr, 0, 0, s * dpr, ox * dpr, oy * dpr);
    const slide = mix(-0.8, 0.35, p) * grid.s;
    const gold = ctx.createLinearGradient(slide, 0, slide + grid.s * 2.2, grid.s * 1.02);
    for (const [at, c] of [[0, "#8a6a2f"], [0.22, "#d4a94f"], [0.38, "#b98d3c"], [0.5, "#fbe9b4"], [0.62, "#c99b45"], [0.78, "#d4a94f"], [1, "#8a6a2f"]] as const) gold.addColorStop(at, c);
    ctx.fillStyle = gold;
    ctx.fill(plate, "evenodd");
    // up close a bar is smaller than the foil's gradient, so shade it across the window as well
    const [left, top] = [-ox / s, -oy / s];
    const light = ctx.createLinearGradient(left, top, left + vw / s, top + vh / s);
    light.addColorStop(0, "rgb(255 246 220 / 0.6)");
    light.addColorStop(mix(0.2, 0.55, p), "rgb(255 246 220 / 0)");
    light.addColorStop(1, "rgb(48 30 6 / 0.62)");
    ctx.globalAlpha = smooth((p - 0.15) / 0.4);
    ctx.fillStyle = light;
    ctx.fill(plate, "evenodd");
    ctx.globalAlpha = holes * 0.75;
    ctx.strokeStyle = "#fff1c9";
    ctx.lineWidth = 0.04;
    ctx.stroke(rims);
    ctx.globalAlpha = 1;
    const icon = grid.patch - 2;
    ctx.drawImage(print, grid.p0 + 1, grid.p0 + 1 + (icon * (1 - 144 / 244)) / 2, icon, (icon * 144) / 244);

    // the DOM card rides along until it has faded
    const k = s / s0;
    scene.style.opacity = String(1 - smooth(p / 0.2));
    scene.style.transform = `translate(${door.x - start.x * k}px, ${door.y - start.y * k}px) scale(${k})`;
  };

  let raf = 0;
  let t0 = 0;
  let opened = false;
  const tick = (now: number) => {
    t0 ||= now;
    const p = clamp((now - t0) / (MS * pace));
    draw(p);
    if (now === t0) onCover();
    if (!opened && p > 0.3) {
      opened = true;
      onOpen();
    }
    if (p < 1) raf = requestAnimationFrame(tick);
    else onDone();
  };
  scene.style.transformOrigin = "0 0";
  scene.style.willChange = "transform, opacity";
  raf = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(raf);
}
