"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/**
 * Full-screen wisteria-forest scene (three.js, lazy-loaded). Static cover-fit camera on the whole painting: no zoom,
 * no close-up. Everything moves inside the image, driven by one shared wind state (smooth-noise gusts, mostly strong,
 * with lulls, blowing left → right): the far boy's haori, trousers, hair and earrings (mask-driven UV displacement),
 * the hanging wisteria strands, and blossoms that fall from under the canopies, drift downwind, settle on the ground
 * and fade. Caption after ~3 s. prefers-reduced-motion (or no WebGL): static image only.
 */

const FADE_MS = 400;
const STATIC_IMAGE = "/media/anime/wisteria-main.webp";

// Scene space = 3840×2160 (the 2560×1440 texture ×1.5).
const SW = 3840;
const SH = 2160;
const CAM_C = { x: 1930, y: 1080 }; // cover-fit centre (clamped to the image)
const CAPTION_AT = 3; // s after first paint
const WIND_MIN = 0.4; // gust floor (lulls); peaks reach 1
const PETAL_MAX = 220;
const PETAL_MIN = 110;
const PETAL_AREA = 12000; // css px² per petal
const SETTLE = 0.6; // s a landed petal rests before fading
const FLAT_TILT = 1.22; // rad: landed petal lying on the ground, seen from a low camera

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const clamp01 = (v: number) => clamp(v, 0, 1);
const smooth = (a: number, b: number, v: number) => {
  const x = clamp01((v - a) / (b - a));
  return x * x * (3 - 2 * x);
};
const hash1 = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const noise1 = (x: number) => {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * f * (f * (f * 6 - 15) + 10);
  return hash1(i) * (1 - u) + hash1(i + 1) * u;
};
/** Half-width (scene px) of the night-sky V at height y; petals never spawn in or next to it. */
const skyHalf = (y: number) => SW * 0.165 * Math.max(0, 1 - Math.pow(clamp01(y / SH / 0.31), 2.2));

const NOISE = /* glsl */ `
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float a = 0.5;
  float s = 0.0;
  for (int i = 0; i < 4; i++) {
    s += a * vnoise(p);
    p = p * 2.03 + vec2(17.1, 9.2);
    a *= 0.5;
  }
  return s;
}
`;

const VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const BG_FRAG = /* glsl */ `
uniform sampler2D uScene;
uniform sampler2D uFar;
uniform sampler2D uMask; // R haori, G trousers, B hair (soft-dilated, same UVs as uFar)
uniform vec2 uRes;
uniform vec4 uCam; // centre.xy (scene px), scale (css px per scene px), anchor y (css px)
uniform float uTime;
uniform float uPhase;
uniform float uWind;
uniform float uWindLag;
varying vec2 vUv;
const vec2 SCENE = vec2(3840.0, 2160.0);
const vec2 FAR_O = vec2(1824.0, 1109.0); // far-boy sprite top-left, scene px (drawn 1:1)
const vec2 FAR_S = vec2(211.0, 368.0);
const vec2 HOOK_L = vec2(80.3, 61.2); // earring hooks, sprite px
const vec2 HOOK_R = vec2(117.1, 61.2);
${NOISE}

float skyMask(vec2 u) {
  float halfW = 0.165 * (1.0 - pow(clamp(u.y / 0.31, 0.0, 1.0), 2.2));
  float inV = 1.0 - smoothstep(-0.025, 0.025, abs(u.x - 0.51) - halfW);
  return inV * (1.0 - smoothstep(0.26, 0.31, u.y));
}

// Hanging strands: horizontal sway growing downward inside the canopies (not sky, not ground). Scene px.
vec2 swayOffset(vec2 sp) {
  vec2 u = sp / SCENE;
  float canopy = (1.0 - skyMask(u)) * (1.0 - smoothstep(0.5, 0.66, u.y));
  float hang = smoothstep(-0.05, 0.5, u.y);
  float strand = 0.6 + 0.4 * sin(sp.x * 0.045 + uPhase * 1.7);
  float gust = vnoise(vec2(u.x * 3.0 - uPhase * 0.6, u.y * 2.0));
  float dx = uWind * (3.0 + 5.0 * gust) + 2.0 * sin(uPhase * 1.3 + u.x * 11.0 + u.y * 7.0);
  float dy = 0.8 * sin(uPhase * 1.9 + u.x * 23.0);
  return vec2(dx * strand, dy) * canopy * hang;
}

float mist(vec2 u) {
  float band = smoothstep(0.34, 0.43, u.y) * (1.0 - smoothstep(0.47, 0.62, u.y));
  float n = fbm(vec2(u.x * 4.0 - uTime * 0.025 - uPhase * 0.05, u.y * 14.0 - uTime * 0.01));
  float low = smoothstep(0.55, 0.7, u.y) * (1.0 - smoothstep(0.78, 0.95, u.y)) * 0.45;
  float n2 = fbm(vec2(u.x * 2.5 - uTime * 0.04 - uPhase * 0.08, u.y * 6.0 + 3.0));
  return band * smoothstep(0.38, 0.8, n) + low * smoothstep(0.45, 0.85, n2);
}

float stars(vec2 sp) {
  vec2 g = sp / 24.0;
  vec2 id = floor(g);
  vec2 f = fract(g);
  float h = hash12(id);
  vec2 pos = vec2(hash12(id + 7.3), hash12(id + 3.1)) * 0.7 + 0.15;
  float d = length(f - pos) * 24.0;
  float tw = 0.5 + 0.5 * sin(uTime * (0.8 + 2.2 * hash12(id + 1.7)) + h * 50.0);
  return step(0.935, h) * smoothstep(2.4, 0.2, d) * tw * tw;
}

// ---- Far boy (all in sprite px; offsets are evaluated at the destination, content sampled at p - off) ----
vec2 rot2(vec2 v, float a) {
  float c = cos(a);
  float s = sin(a);
  return vec2(c * v.x - s * v.y, s * v.x + c * v.y);
}
float inBox(vec2 q) {
  return step(0.0, q.x) * step(q.x, 1.0) * step(0.0, q.y) * step(q.y, 1.0);
}
vec4 farTex(vec2 p) {
  vec2 q = p / FAR_S;
  return texture2D(uFar, vec2(q.x, 1.0 - q.y)) * inBox(q); // out of box = transparent
}
vec3 farMask(vec2 p) {
  vec2 q = p / FAR_S;
  return smoothstep(0.25, 0.75, texture2D(uMask, vec2(q.x, 1.0 - q.y)).rgb) * inBox(q);
}
float segDist(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h);
}
// 0 on the hands, sword guards and blades (rigid), smooth to 1 by ~14 px away.
float pinAt(vec2 p) {
  float hands = min(distance(p, vec2(43.0, 207.0)), distance(p, vec2(152.0, 207.0))) - 3.0;
  float swords = min(segDist(p, vec2(40.0, 214.0), vec2(8.0, 310.0)), segDist(p, vec2(150.0, 214.0), vec2(205.0, 356.0)));
  return smoothstep(4.0, 14.0, min(hands, swords));
}

// Haori: 0 at collar/shoulders, strongest at hem + sleeve bottoms; ripples travel down and downwind.
vec2 haoriField(vec2 p, out float fold) {
  float side = p.x - 99.0;
  float env = pow(smoothstep(84.0, 230.0, p.y), 1.6);
  float edge = max(smoothstep(16.0, 48.0, abs(side)), smoothstep(194.0, 226.0, p.y));
  env *= mix(0.45, 1.0, edge); // torso core calmer than hem and sleeves
  float sleeve = smoothstep(34.0, 52.0, abs(side)) * smoothstep(120.0, 205.0, p.y);
  float downW = step(0.0, side);
  float g = vnoise(vec2(p.y * 0.028 - uPhase * 1.25, p.x * 0.018 + uTime * 0.27));
  float arg = p.y * 0.085 + p.x * 0.04 - uPhase * 4.6;
  float r2 = sin(p.y * 0.19 - p.x * 0.06 - uPhase * 7.4 + 1.7);
  float flutter = sin(p.y * 0.36 + p.x * 0.22 - uPhase * 12.0);
  float dx = uWind * (4.4 + 3.2 * g) + (1.5 + 2.6 * uWind) * sin(arg) + (0.4 + 0.6 * uWind) * r2;
  float dy = (0.5 + 0.9 * uWind) * cos(arg + 0.6) - smoothstep(196.0, 230.0, p.y) * uWind * (1.0 + 1.6 * g); // hem lift
  // Downwind sleeve streams out and lifts; upwind sleeve presses in against the body and flutters.
  dx += sleeve * downW * uWind * (1.6 + 1.6 * g);
  dy -= sleeve * downW * uWind * (1.2 + 1.4 * g) * smoothstep(170.0, 222.0, p.y);
  dx += sleeve * (1.0 - downW) * (0.8 * uWind + (0.5 + 1.3 * uWind) * flutter);
  dy += sleeve * (1.0 - downW) * (0.3 + 0.7 * uWind) * flutter;
  fold = cos(arg) * env;
  return vec2(dx, dy) * env;
}

// Trousers: billow downwind, 0 at the waist and at the leg wraps, max mid-shin; each leg its own phase.
vec2 trouserField(vec2 p, out float fold) {
  float env = smoothstep(226.0, 256.0, p.y) * (1.0 - smoothstep(274.0, 300.0, p.y));
  float leg = smoothstep(92.0, 100.0, p.x);
  float arg = uPhase * (5.2 + 1.1 * leg) + leg * 2.3 - p.y * 0.13 - p.x * 0.05;
  float g = vnoise(vec2(p.y * 0.05 - uPhase * 1.5, leg * 5.0 + uTime * 0.35));
  float dx = uWind * (2.4 + 2.0 * g) + (0.9 + 1.5 * uWind) * sin(arg);
  float dy = (0.3 + 0.5 * uWind) * cos(arg * 1.3 + p.x * 0.1);
  fold = cos(arg) * env;
  return vec2(dx, dy) * env;
}

// Hair: spikes stream downwind and flutter, pinned at the crown.
vec2 hairField(vec2 p) {
  vec2 hp = p - vec2(99.0, 38.0);
  float hd = length(hp);
  vec2 dir = hp / max(hd, 1.0);
  float ang = atan(hp.y, hp.x + 0.0001);
  float hw = smoothstep(4.0, 30.0, hd);
  float spikes = 0.55 * sin(ang * 7.0 + uPhase * 6.2) + 0.45 * sin(ang * 4.0 - uPhase * 4.4 + hd * 0.22);
  float g = vnoise(dir * 1.8 + vec2(4.0, uPhase * 1.1));
  vec2 stream = vec2(uWind * (2.0 + 1.6 * g), -0.6 * uWind * smoothstep(-0.3, 0.9, dir.x));
  vec2 flut = dir * spikes * (0.4 + 0.8 * uWind) + vec2(-dir.y, dir.x) * spikes * (0.3 + 0.5 * uWind);
  return (stream + flut) * hw;
}

float earBox(vec2 p, vec2 hook) {
  vec2 d = p - hook;
  return step(-3.0, d.x) * step(d.x, 3.0) * step(-0.5, d.y) * step(d.y, 12.5);
}

vec3 farBoy(vec3 c, vec2 fp) {
  float fH;
  float fT;
  vec2 oH = haoriField(fp, fH);
  vec2 oT = trouserField(fp, fT);
  vec2 oA = hairField(fp);
  // Weight = mask at the destination OR at the look-back source, so cloth both vacates and billows past its edge.
  vec3 m0 = farMask(fp);
  float wH = max(m0.r, farMask(fp - oH).r);
  float wT = max(m0.g, farMask(fp - oT).g);
  float wA = max(m0.b, farMask(fp - oA).b);
  vec2 off = mix(mix(oT * wT, oA, wA), oH, wH); // haori over hair over trousers
  float pin = min(pinAt(fp), pinAt(fp - off));
  off *= pin;
  float shade = 1.0 + (0.08 * fH * wH + 0.06 * fT * wT * (1.0 - wH)) * pin;
  vec2 src = fp - off;

  // Earrings: pendulum about each hook, lagging the gust (positive wind swings the bottom downwind).
  float sw = 0.28 * uWindLag;
  float aL = -(sw + (0.05 + 0.11 * uWind) * sin(uPhase * 2.7));
  float aR = -(sw + (0.05 + 0.11 * uWind) * sin(uPhase * 2.7 + 1.3));
  vec2 sL = HOOK_L + rot2(fp - HOOK_L, -aL);
  vec2 sR = HOOK_R + rot2(fp - HOOK_R, -aR);
  if (earBox(sL, HOOK_L) > 0.5) { src = sL; shade = 1.0; }
  else if (earBox(sR, HOOK_R) > 0.5) { src = sR; shade = 1.0; }
  else if (earBox(fp, HOOK_L) > 0.5) { src = vec2(HOOK_L.x + 4.5, fp.y); shade = 1.0; } // patch the vacated spot
  else if (earBox(fp, HOOK_R) > 0.5) { src = vec2(HOOK_R.x - 4.5, fp.y); shade = 1.0; }

  vec4 b = farTex(src);
  return mix(c, b.rgb * shade, b.a);
}

void main() {
  vec2 fragPx = vec2(vUv.x, 1.0 - vUv.y) * uRes;
  vec2 sp = (fragPx - vec2(0.5 * uRes.x, uCam.w)) / uCam.z + uCam.xy;
  vec2 u = sp / SCENE;
  vec2 su = (sp - swayOffset(sp)) / SCENE;
  vec3 c = texture2D(uScene, vec2(su.x, 1.0 - su.y)).rgb;
  c += vec3(0.86, 0.88, 1.0) * stars(sp) * skyMask(u) * 0.85;
  c += vec3(0.56, 0.48, 0.95) * mist(u) * 0.26;
  vec2 sd = (sp - vec2(1931.0, 1475.0)) / vec2(92.0, 12.0);
  c *= 1.0 - 0.38 * exp(-dot(sd, sd)); // boy ground shadow
  vec2 fp = sp - FAR_O;
  if (fp.x > -16.0 && fp.y > -16.0 && fp.x < FAR_S.x + 16.0 && fp.y < FAR_S.y + 16.0) c = farBoy(c, fp);
  vec2 v = vUv - 0.5;
  c *= 1.0 - 0.42 * smoothstep(0.32, 0.92, length(v * vec2(1.0, 1.15)));
  gl_FragColor = vec4(c, 1.0);
}
`;

const PETAL_VERT = /* glsl */ `
uniform vec4 uCam;
uniform vec2 uRes;
attribute vec3 aColor;
attribute vec4 aInfo;  // softness, shape (0 floret, 1 teardrop), alpha, glow
attribute vec2 aExtra; // light, behind-the-boy flag
varying vec2 vQ;
varying vec3 vColor;
varying vec4 vInfo;
varying vec2 vScene;
varying float vBehind;
void main() {
  vQ = uv * 2.0 - 1.0;
  vColor = aColor * aExtra.x;
  vInfo = aInfo;
  vBehind = aExtra.y;
  vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
  vScene = (vec2(wp.x, -wp.y) - vec2(0.5 * uRes.x, uCam.w)) / uCam.z + uCam.xy;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const PETAL_FRAG = /* glsl */ `
uniform sampler2D uFar;
varying vec2 vQ;
varying vec3 vColor;
varying vec4 vInfo;
varying vec2 vScene;
varying float vBehind;
void main() {
  // The blossom fills the inner 2/3 of the quad; the rim is left for the soft glow.
  vec2 q = vQ * 1.5;
  float d;
  if (vInfo.y < 0.5) {
    float a = atan(q.y, q.x + 0.0001);
    d = length(q) / (0.92 * (0.62 + 0.3 * pow(abs(cos(2.0 * a)), 0.6)));
  } else {
    d = length(vec2(q.x * (1.0 + 0.9 * max(q.y, 0.0)) / 0.62, q.y / 0.95));
  }
  float body = 1.0 - smoothstep(1.0 - vInfo.x - 0.06, 1.0, d);
  float halo = vInfo.w * 0.42 * exp(-d * d * 1.1) * (1.0 - smoothstep(0.65, 1.0, length(vQ)));
  float alpha = max(body * vInfo.z, halo * vInfo.z);
  if (vBehind > 0.5) {
    // Petals that land behind the boy are hidden by his silhouette.
    vec2 fq = (vScene - vec2(1824.0, 1109.0)) / vec2(211.0, 368.0);
    float inside = step(0.0, fq.x) * step(fq.x, 1.0) * step(0.0, fq.y) * step(fq.y, 1.0);
    alpha *= 1.0 - inside * texture2D(uFar, vec2(fq.x, 1.0 - fq.y)).a;
  }
  if (alpha < 0.004) discard;
  vec3 shaded = mix(vColor * 1.2, vColor * 0.88, smoothstep(0.0, 1.0, d)) * (1.0 + 0.22 * vInfo.w);
  shaded += vec3(1.0, 0.95, 0.8) * 0.2 * exp(-d * d * 18.0);
  vec3 col = mix(vColor * 1.3, shaded, body);
  gl_FragColor = vec4(col, alpha);
}
`;

// Wisteria tones (lilac / violet / lavender weighted), one pale pink-white.
const PALETTE = ["#C9A7F0", "#B28AE6", "#9C7BDB", "#E3CCFA", "#C9A7F0", "#B28AE6", "#9C7BDB", "#F4E1F4"].map((h) => [
  parseInt(h.slice(1, 3), 16) / 255,
  parseInt(h.slice(3, 5), 16) / 255,
  parseInt(h.slice(5, 7), 16) / 255,
]);

export default function WisteriaScene({ onClose }: { onClose: () => void }) {
  const [reduced] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [failed, setFailed] = useState(false);
  const [visible, setVisible] = useState(false);
  const [painted, setPainted] = useState(false);
  const [caption, setCaption] = useState(false);
  const [closing, setClosing] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  const closeState = useRef({ closing: false, timer: 0 });

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const requestClose = useCallback(() => {
    const s = closeState.current;
    if (s.closing) return;
    s.closing = true;
    setClosing(true);
    s.timer = window.setTimeout(() => onCloseRef.current(), FADE_MS);
  }, []);

  // Focus, scroll lock, fade in.
  useEffect(() => {
    const state = closeState.current;
    closeRef.current?.focus();
    const body = document.body;
    const prevOverflow = body.style.overflow;
    body.style.overflow = "hidden";
    const id = requestAnimationFrame(() => setVisible(true));
    return () => {
      cancelAnimationFrame(id);
      window.clearTimeout(state.timer);
      body.style.overflow = prevOverflow;
    };
  }, []);

  // Esc closes; Tab stays on the only control.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        requestClose();
      } else if (e.key === "Tab") {
        e.preventDefault();
        closeRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [requestClose]);

  useEffect(() => {
    if (reduced) return;
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    if (!canvas || !host) return;
    let disposed = false;
    let cleanup: (() => void) | null = null;

    const setup = async () => {
      const THREE = await import("three");
      if (disposed) return;
      const loader = new THREE.TextureLoader();
      const textures = await Promise.all(
        ["wisteria-scene.webp", "tanjiro-far.webp", "tanjiro-far-mask.png"].map((f) => loader.loadAsync(`/media/anime/${f}`)),
      ).catch(() => null);
      if (!textures) {
        if (!disposed) setFailed(true);
        return;
      }
      if (disposed) {
        textures.forEach((tx) => tx.dispose());
        return;
      }
      const [sceneTex, farTex, maskTex] = textures;

      const renderer = (() => {
        try {
          return new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
        } catch {
          return null;
        }
      })();
      if (!renderer) {
        textures.forEach((tx) => tx.dispose());
        setFailed(true);
        return;
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setClearColor(0x000000, 1);
      const scene = new THREE.Scene();
      const camera = new THREE.OrthographicCamera(0, 1, 0, -1, -1000, 1000);

      // Shared uniforms (same objects in every material).
      const shared = {
        uTime: { value: 0 },
        uPhase: { value: 0 },
        uWind: { value: 0.6 },
        uWindLag: { value: 0.6 },
      };
      const camVec = new THREE.Vector4(CAM_C.x, CAM_C.y, 1, 0.5);
      const resVec = new THREE.Vector2(1, 1);

      const quad = new THREE.PlaneGeometry(1, 1);
      const bgMat = new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: BG_FRAG,
        depthTest: false,
        depthWrite: false,
        uniforms: {
          ...shared,
          uScene: { value: sceneTex },
          uFar: { value: farTex },
          uMask: { value: maskTex },
          uRes: { value: resVec },
          uCam: { value: camVec },
        },
      });
      const bg = new THREE.Mesh(quad, bgMat);
      bg.renderOrder = 0;
      bg.frustumCulled = false;
      scene.add(bg);

      // Falling wisteria: one instanced layer in scene coordinates, spawned under the canopies, landing on the ground.
      const petalMat = new THREE.ShaderMaterial({
        vertexShader: PETAL_VERT,
        fragmentShader: PETAL_FRAG,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: { uCam: { value: camVec }, uRes: { value: resVec }, uFar: { value: farTex } },
      });
      type Petal = {
        x: number;
        y: number;
        d: number; // depth 0 (far, centre) → 1 (near, sides)
        gy: number; // ground y where it lands
        size: number;
        vy: number;
        sway: number;
        freq: number;
        phase: number;
        rx: number;
        ry: number;
        rz: number;
        sx: number;
        sy: number;
        sz: number;
        tRx: number;
        tRy: number;
        landed: boolean;
        age: number;
        life: number;
        fade: number;
        alpha: number;
      };
      const petalGeo = new THREE.PlaneGeometry(1, 1);
      const colors = new Float32Array(PETAL_MAX * 3);
      const info = new Float32Array(PETAL_MAX * 4);
      const extra = new Float32Array(PETAL_MAX * 2);
      const infoAttr = new THREE.InstancedBufferAttribute(info, 4).setUsage(THREE.DynamicDrawUsage);
      const extraAttr = new THREE.InstancedBufferAttribute(extra, 2).setUsage(THREE.DynamicDrawUsage);
      petalGeo.setAttribute("aColor", new THREE.InstancedBufferAttribute(colors, 3));
      petalGeo.setAttribute("aInfo", infoAttr);
      petalGeo.setAttribute("aExtra", extraAttr);
      const petalMesh = new THREE.InstancedMesh(petalGeo, petalMat, PETAL_MAX);
      petalMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      petalMesh.frustumCulled = false;
      petalMesh.renderOrder = 1;
      scene.add(petalMesh);
      const dummy = new THREE.Object3D();
      const petals: Petal[] = [];
      let W = 1;
      let H = 1;
      let cam = { S: 1, cx: CAM_C.x, cy: CAM_C.y };

      const spawn = (i: number, prefill: boolean) => {
        const p = petals[i];
        const r = Math.random();
        const back = r >= 0.86;
        if (r < 0.43) {
          // left canopy, kept clear of the sky V
          p.y = 350 + Math.random() * 900;
          p.x = Math.random() * Math.min(1650, CAM_C.x + 28 - skyHalf(p.y) - 160);
        } else if (!back) {
          // right canopy
          p.y = 350 + Math.random() * 900;
          const xMin = Math.max(2250, CAM_C.x + 28 + skyHalf(p.y) + 60);
          p.x = xMin + Math.random() * (SW - xMin);
        } else {
          // back trees behind the boy (below the sky V)
          p.x = 1650 + Math.random() * 600;
          p.y = 780 + Math.random() * 570;
        }
        p.d = back ? Math.random() * 0.12 : clamp(Math.abs(p.x - CAM_C.x) / 1900 + (Math.random() - 0.5) * 0.24, 0.12, 1);
        p.gy = Math.max(p.y + 80, Math.min(2140, 1440 + 680 * p.d + (Math.random() - 0.5) * 60));
        p.size = (8 + 22 * p.d) * (0.8 + Math.random() * 0.4); // blossom diameter, scene px
        p.vy = 55 + 95 * p.d + Math.random() * 25;
        p.sway = 14 + Math.random() * 40;
        p.freq = 0.6 + Math.random() * 1.2;
        p.phase = Math.random() * Math.PI * 2;
        p.rx = Math.random() * Math.PI;
        p.ry = Math.random() * Math.PI;
        p.rz = Math.random() * Math.PI * 2;
        p.sx = (Math.random() - 0.5) * 3.2;
        p.sy = (Math.random() - 0.5) * 3.2;
        p.sz = (Math.random() - 0.5) * 1.6;
        p.tRx = 0;
        p.tRy = 0;
        p.landed = false;
        p.age = 0;
        p.life = 0;
        p.fade = 2 + Math.random();
        p.alpha = 0.8 + Math.random() * 0.17;
        info[i * 4] = 0.06 + 0.16 * p.d;
        info[i * 4 + 1] = Math.random() < 0.6 ? 0 : 1;
        info[i * 4 + 3] = 0.3 + 0.5 * p.d;
        extra[i * 2 + 1] = p.gy < 1478 ? 1 : 0; // lands behind the boy's feet → occluded by him
        if (prefill) {
          p.life = 10;
          const drift = 80 * (0.5 + 0.8 * p.d);
          if (Math.random() < 0.14) {
            p.x += ((p.gy - p.y) / p.vy) * drift;
            p.y = p.gy;
            p.landed = true;
            p.age = Math.random() * (SETTLE + p.fade);
            p.rx = p.tRx = FLAT_TILT;
            p.ry = p.tRy = 0;
            p.sz = 0;
          } else {
            const fall = Math.random() * (p.gy - p.y);
            p.x += (fall / p.vy) * drift;
            p.y += fall;
          }
        }
      };
      for (let i = 0; i < PETAL_MAX; i++) {
        colors.set(PALETTE[Math.floor(Math.random() * PALETTE.length)], i * 3);
        petals.push({ x: 0, y: 0, d: 0, gy: 0, size: 0, vy: 0, sway: 0, freq: 0, phase: 0, rx: 0, ry: 0, rz: 0, sx: 0, sy: 0, sz: 0, tRx: 0, tRy: 0, landed: false, age: 0, life: 0, fade: 2, alpha: 1 });
        spawn(i, true);
      }

      const updatePetals = (dt: number, t: number, wind: number) => {
        const { S, cx, cy } = cam;
        for (let i = 0; i < petalMesh.count; i++) {
          const p = petals[i];
          if (!p.landed) {
            p.life += dt;
            const gust = 0.7 + 0.6 * noise1(t * 0.7 + p.phase * 5);
            p.x += ((22 + 150 * wind * gust) * (0.5 + 0.8 * p.d) + Math.cos(t * p.freq + p.phase) * p.sway) * dt;
            const flutter = 0.65 + 0.5 * (0.5 + 0.5 * Math.sin(t * p.freq * 1.7 + p.phase * 2));
            p.y += p.vy * flutter * (1 + 0.15 * wind) * dt;
            const spin = 1 + 1.6 * wind;
            p.rx += p.sx * spin * dt;
            p.ry += p.sy * spin * dt;
            p.rz += p.sz * spin * dt;
            if (p.y >= p.gy) {
              // land: settle flat (nearest flat orientation), stop
              p.y = p.gy;
              p.landed = true;
              p.age = 0;
              const bx = Math.PI * Math.round(p.rx / Math.PI);
              p.tRx = p.rx >= bx ? bx + FLAT_TILT : bx - FLAT_TILT;
              p.tRy = Math.PI * Math.round(p.ry / Math.PI);
            } else if (p.x > SW + 80) spawn(i, false);
          } else {
            p.age += dt;
            const k = 1 - Math.exp(-dt * 8);
            p.rx += (p.tRx - p.rx) * k;
            p.ry += (p.tRy - p.ry) * k;
            p.sz *= Math.exp(-dt * 5);
            p.rz += p.sz * dt;
            if (p.age > SETTLE + p.fade) spawn(i, false);
          }
          const fadeIn = smooth(0, 0.8, p.life);
          const fadeOut = p.landed ? 1 - smooth(SETTLE, SETTLE + p.fade, p.age) : 1;
          info[i * 4 + 2] = p.alpha * fadeIn * fadeOut;
          extra[i * 2] = p.landed ? 0.76 : 1.14 - 0.34 * smooth(1250, p.gy, p.y); // brighter under canopy, dimmer on ground
          dummy.position.set((p.x - cx) * S + W / 2, -((p.y - cy) * S + H / 2), 0);
          dummy.rotation.set(p.rx, p.ry, p.rz);
          dummy.scale.setScalar(p.size * 1.5 * S); // quad = 1.5 × blossom (rim = glow)
          dummy.updateMatrix();
          petalMesh.setMatrixAt(i, dummy.matrix);
        }
        petalMesh.instanceMatrix.needsUpdate = true;
        infoAttr.needsUpdate = true;
        extraAttr.needsUpdate = true;
      };

      const resize = () => {
        W = host.clientWidth || window.innerWidth || 1;
        H = host.clientHeight || window.innerHeight || 1;
        renderer.setSize(W, H, false);
        camera.right = W;
        camera.bottom = -H;
        camera.updateProjectionMatrix();
        bg.scale.set(W, H, 1);
        bg.position.set(W / 2, -H / 2, 0);
        resVec.set(W, H);
        // Static cover-fit, centred on CAM_C (clamped so the image always covers the screen).
        const S = Math.max(W / SW, H / SH);
        cam = { S, cx: clamp(CAM_C.x, W / 2 / S, SW - W / 2 / S), cy: clamp(CAM_C.y, H / 2 / S, SH - H / 2 / S) };
        camVec.set(cam.cx, cam.cy, S, H / 2);
        petalMesh.count = Math.round(clamp((W * H) / PETAL_AREA, PETAL_MIN, PETAL_MAX));
      };
      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(host);

      let raf = 0;
      let last = performance.now();
      let t = 0;
      let wind = 0.6;
      let windLag = 0.6;
      let phase = 0;
      let captionShown = false;
      let painted = false;
      let paintedAt = 0;

      const frame = (now: number) => {
        raf = requestAnimationFrame(frame);
        // rAF's timestamp can be older than performance.now(): never step backwards.
        // The clock starts at the first rendered frame (t = 0 there).
        const dt = painted ? Math.min(0.05, Math.max(0, (now - last) / 1000)) : 0;
        last = now;
        t += dt;

        const g = noise1(t * 0.3) * 0.65 + noise1(t * 0.9 + 31.7) * 0.35;
        wind = WIND_MIN + (1 - WIND_MIN) * smooth(0.28, 0.72, g);
        windLag += (wind - windLag) * (1 - Math.exp(-dt * 1.4));
        phase += dt * (0.8 + 1.7 * wind);
        shared.uTime.value = t;
        shared.uPhase.value = phase;
        shared.uWind.value = wind;
        shared.uWindLag.value = windLag;

        updatePetals(dt, t, wind);
        renderer.render(scene, camera);

        if (!painted) {
          painted = true;
          paintedAt = now;
          setPainted(true); // fades the placeholder image out over the first WebGL frame
        }
        // Wall clock, not t: t advances at most 0.05 s per frame, so slow devices would show it late.
        if (!captionShown && now - paintedAt > CAPTION_AT * 1000) {
          captionShown = true;
          setCaption(true);
        }
      };

      const start = () => {
        if (raf || document.hidden) return;
        last = performance.now();
        raf = requestAnimationFrame(frame);
      };
      const stop = () => {
        cancelAnimationFrame(raf);
        raf = 0;
      };
      const onVisibility = () => (document.hidden ? stop() : start());
      document.addEventListener("visibilitychange", onVisibility);
      renderer.compile(scene, camera); // compile shaders up front so the first frame doesn't hitch
      start();

      cleanup = () => {
        stop();
        document.removeEventListener("visibilitychange", onVisibility);
        ro.disconnect();
        petalMesh.dispose();
        petalGeo.dispose();
        quad.dispose();
        bgMat.dispose();
        petalMat.dispose();
        textures.forEach((tx) => tx.dispose());
        renderer.dispose();
        renderer.forceContextLoss();
      };
    };

    void setup();
    return () => {
      disposed = true;
      cleanup?.();
    };
  }, [reduced]);

  if (typeof document === "undefined") return null;
  const staticMode = reduced || failed;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Wisteria forest scene"
      className={`fixed inset-0 z-[100] touch-none overflow-hidden bg-black transition-opacity duration-400 ease-out ${
        visible && !closing ? "opacity-100" : "opacity-0"
      }`}
    >
      {!staticMode && <canvas ref={canvasRef} aria-hidden className="absolute inset-0 size-full" />}
      {/* Wide-shot still: the whole scene in static mode, otherwise a placeholder that fades out once WebGL has painted. */}
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-0 bg-cover bg-center transition-opacity duration-700 ease-out ${
          staticMode || !painted ? "opacity-100" : "opacity-0"
        }`}
        style={{ backgroundImage: `url(${STATIC_IMAGE})` }}
      />

      {!staticMode && (
        <>
          <div
            aria-hidden
            className={`pointer-events-none absolute inset-x-0 bottom-0 h-48 bg-linear-to-t from-black/55 to-transparent transition-opacity duration-1000 ${
              caption ? "opacity-100" : "opacity-0"
            }`}
          />
          <div
            className={`pointer-events-none absolute bottom-12 left-8 max-w-[min(32rem,calc(100vw-4rem))] transition-all duration-1000 ease-silk sm:bottom-16 sm:left-12 ${
              caption ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
            }`}
          >
            <p className="eyebrow">EUTOPIA Experiences</p>
            <p className="mt-2 font-display text-lg leading-snug text-cream [text-shadow:0_1px_14px_rgba(0,0,0,0.6)] sm:text-xl">
              Anime Conventions and Fandom Expos
            </p>
          </div>
        </>
      )}

      <button
        ref={closeRef}
        type="button"
        aria-label="Close"
        onClick={requestClose}
        className="absolute right-4 top-4 z-10 grid size-11 place-items-center rounded-full border border-gold/60 bg-black/35 text-gold-light backdrop-blur-sm transition-colors hover:border-gold-light hover:bg-black/55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-light sm:right-6 sm:top-6"
      >
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
          <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
        </svg>
      </button>
    </div>,
    document.body,
  );
}
