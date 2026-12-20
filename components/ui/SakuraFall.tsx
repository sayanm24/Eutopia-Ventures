"use client";

import { useEffect, useRef } from "react";

/**
 * Cherry-blossom petals that fall over the parent element while the pointer is on it (three.js).
 * Put it inside a `relative overflow-hidden` box. three.js loads on the first hover only;
 * nothing runs for prefers-reduced-motion. Petals already falling finish their fall after the pointer leaves.
 */
export function SakuraFall({ density = 1 }: { density?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    if (!canvas || !host) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let disposed = false;
    let hovering = false;
    let start: (() => void) | null = null;
    let cleanupScene: (() => void) | null = null;
    let loading = false;

    const setup = async () => {
      loading = true;
      const THREE = await import("three");
      if (disposed) return;

      const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      const scene = new THREE.Scene();
      // Pixel-space camera: x 0..w to the right, y 0..-h downwards.
      const camera = new THREE.OrthographicCamera(0, 1, 0, -1, -200, 200);

      // Petal: a rounded teardrop with the small notch at the tip, like a real sakura petal.
      const shape = new THREE.Shape();
      shape.moveTo(0, -1);
      shape.bezierCurveTo(0.95, -0.55, 0.85, 0.65, 0.28, 1);
      shape.lineTo(0, 0.78);
      shape.lineTo(-0.28, 1);
      shape.bezierCurveTo(-0.85, 0.65, -0.95, -0.55, 0, -1);
      const geometry = new THREE.ShapeGeometry(shape, 8);
      const material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, transparent: true, opacity: 0.92, depthWrite: false });

      let w = 1;
      let h = 1;
      const count = () => Math.round(Math.min(90, Math.max(28, (w * h) / 9000)) * density);
      const MAX = Math.round(90 * density);
      const mesh = new THREE.InstancedMesh(geometry, material, MAX);
      mesh.frustumCulled = false;
      scene.add(mesh);

      const pinks = ["#F9D3E1", "#F5B5CB", "#F2A2BC", "#FCE4EC", "#EE93B0"].map((c) => new THREE.Color(c));
      type P = { x: number; y: number; size: number; vy: number; sway: number; freq: number; phase: number; rx: number; ry: number; rz: number; sx: number; sy: number; sz: number; alive: boolean };
      const petals: P[] = Array.from({ length: MAX }, (_, i) => {
        mesh.setColorAt(i, pinks[i % pinks.length]);
        return { x: 0, y: 0, size: 0, vy: 0, sway: 0, freq: 0, phase: 0, rx: 0, ry: 0, rz: 0, sx: 0, sy: 0, sz: 0, alive: false };
      });
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

      const spawn = (p: P, spreadAbove: boolean) => {
        p.x = Math.random() * w;
        p.y = -16 - (spreadAbove ? Math.random() * Math.min(h * 0.6, 260) : Math.random() * 40);
        p.size = 6 + Math.random() * 7;
        p.vy = 38 + Math.random() * 48; // px per second
        p.sway = 18 + Math.random() * 34;
        p.freq = 0.6 + Math.random() * 1.1;
        p.phase = Math.random() * Math.PI * 2;
        p.rx = Math.random() * Math.PI;
        p.ry = Math.random() * Math.PI;
        p.rz = Math.random() * Math.PI * 2;
        p.sx = (Math.random() - 0.5) * 3;
        p.sy = (Math.random() - 0.5) * 3;
        p.sz = (Math.random() - 0.5) * 2;
        p.alive = true;
      };

      const resize = () => {
        w = host.clientWidth || 1;
        h = host.clientHeight || 1;
        renderer.setSize(w, h, false);
        camera.right = w;
        camera.bottom = -h;
        camera.updateProjectionMatrix();
      };
      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(host);

      const dummy = new THREE.Object3D();
      const hidden = new THREE.Matrix4().makeScale(0, 0, 0);
      let raf = 0;
      let last = 0;
      let t = 0;

      const frame = (now: number) => {
        // rAF's timestamp can be a little older than performance.now(): never step backwards.
        const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
        last = now;
        t += dt;
        const active = count();
        let anyAlive = false;
        for (let i = 0; i < MAX; i++) {
          const p = petals[i];
          if (!p.alive) {
            if (hovering && i < active) spawn(p, false);
            else {
              mesh.setMatrixAt(i, hidden);
              continue;
            }
          }
          p.y += p.vy * dt;
          p.rx += p.sx * dt;
          p.ry += p.sy * dt;
          p.rz += p.sz * dt;
          if (p.y > h + 20) {
            p.alive = false;
            if (hovering && i < active) spawn(p, false);
            else {
              mesh.setMatrixAt(i, hidden);
              continue;
            }
          }
          anyAlive = true;
          dummy.position.set(p.x + Math.sin(t * p.freq + p.phase) * p.sway, -p.y, 0);
          dummy.rotation.set(p.rx, p.ry, p.rz);
          dummy.scale.setScalar(p.size);
          dummy.updateMatrix();
          mesh.setMatrixAt(i, dummy.matrix);
        }
        mesh.instanceMatrix.needsUpdate = true;
        renderer.render(scene, camera);
        if (anyAlive || hovering) raf = requestAnimationFrame(frame);
        else raf = 0;
      };

      start = () => {
        const active = count();
        // First burst: spread petals above the card so they drift in, not all at once.
        for (let i = 0; i < active; i++) if (!petals[i].alive) spawn(petals[i], true);
        if (!raf) {
          last = performance.now();
          raf = requestAnimationFrame(frame);
        }
      };

      cleanupScene = () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        geometry.dispose();
        material.dispose();
        mesh.dispose();
        renderer.dispose();
      };

      if (hovering) start();
    };

    const enter = () => {
      hovering = true;
      if (start) start();
      else if (!loading) void setup();
    };
    const leave = () => {
      hovering = false;
    };
    host.addEventListener("pointerenter", enter);
    host.addEventListener("pointerleave", leave);
    return () => {
      disposed = true;
      host.removeEventListener("pointerenter", enter);
      host.removeEventListener("pointerleave", leave);
      cleanupScene?.();
    };
  }, [density]);

  return <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute inset-0 z-[1] size-full" />;
}
