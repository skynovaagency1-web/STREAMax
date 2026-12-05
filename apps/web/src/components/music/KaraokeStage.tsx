"use client";

import { useEffect, useRef } from "react";

/**
 * "Your stage": the singer's cut-out photo under a hanging vintage microphone,
 * with smoke and a warm key light (after the user's studio-portrait reference,
 * recoloured to the Davimax sand palette). The smoke swells with the voice level.
 */
export function KaraokeStage({
  cutout,
  level,
  name,
  canvasRef,
}: {
  cutout: HTMLCanvasElement | null;
  level: React.RefObject<number>;
  name: string;
  canvasRef?: React.RefObject<HTMLCanvasElement | null>;
}) {
  const own = useRef<HTMLCanvasElement>(null);
  const ref = canvasRef ?? own;
  const toned = useRef<HTMLCanvasElement | null>(null);
  const nameRef = useRef(name);
  nameRef.current = name;

  // Warm-tone the cut-out once so it sits in the scene's light.
  useEffect(() => {
    if (!cutout) {
      toned.current = null;
      return;
    }
    const c = document.createElement("canvas");
    c.width = cutout.width;
    c.height = cutout.height;
    const x = c.getContext("2d")!;
    x.drawImage(cutout, 0, 0);
    x.globalCompositeOperation = "source-atop";
    x.fillStyle = "rgba(138,119,101,0.22)";
    x.fillRect(0, 0, c.width, c.height);
    // Rim light on the side facing the mic.
    const g = x.createLinearGradient(0, 0, c.width * 0.5, 0);
    g.addColorStop(0, "rgba(242,230,216,0.35)");
    g.addColorStop(1, "rgba(242,230,216,0)");
    x.globalCompositeOperation = "soft-light";
    x.fillStyle = g;
    x.fillRect(0, 0, c.width, c.height);
    // Blend modes paint transparent pixels too: restore the cut-out's alpha.
    x.globalCompositeOperation = "destination-in";
    x.drawImage(cutout, 0, 0);
    toned.current = c;
  }, [cutout]);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext("2d")!;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const puffs = Array.from({ length: 16 }, (_, i) => ({
      x: 0.35 + Math.random() * 0.75,
      y: 0.05 + Math.random() * 0.4,
      r: 0.12 + Math.random() * 0.16,
      s: (Math.random() - 0.5) * 0.012,
      p: i * 1.7,
    }));
    let raf = 0;
    let smooth = 0;
    const t0 = performance.now();

    const draw = () => {
      const dpr = Math.min(2, devicePixelRatio);
      const w = cv.clientWidth;
      const h = cv.clientHeight;
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
        cv.width = Math.round(w * dpr);
        cv.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const t = (performance.now() - t0) / 1000;
      smooth += ((level.current ?? 0) - smooth) * 0.15;
      const L = smooth;

      // Backdrop: warm sand studio wall, brighter where the smoke is.
      const bg = ctx.createLinearGradient(0, 0, w * 0.4, h);
      bg.addColorStop(0, "#6c5d50");
      bg.addColorStop(0.55, "#534133");
      bg.addColorStop(1, "#221b17");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      const glow = ctx.createRadialGradient(w * 0.15, h * 0.85, 0, w * 0.15, h * 0.85, w * 0.7);
      glow.addColorStop(0, "rgba(205,182,158,0.35)");
      glow.addColorStop(1, "rgba(205,182,158,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      // Smoke.
      ctx.globalCompositeOperation = "screen";
      for (const p of puffs) {
        const px = ((p.x + Math.sin(t * 0.15 + p.p) * 0.03 + p.s * t) % 1.2) * w;
        const py = (p.y + Math.cos(t * 0.2 + p.p) * 0.02) * h;
        const r = (p.r * (1 + L * 0.6) + Math.sin(t * 0.3 + p.p) * 0.01) * Math.max(w, h);
        const g = ctx.createRadialGradient(px, py, 0, px, py, r);
        const a = 0.22 + L * 0.22;
        g.addColorStop(0, `rgba(242,230,216,${a})`);
        g.addColorStop(0.5, `rgba(205,182,158,${a * 0.5})`);
        g.addColorStop(1, "rgba(205,182,158,0)");
        ctx.fillStyle = g;
        ctx.fillRect(px - r, py - r, r * 2, r * 2);
      }
      ctx.globalCompositeOperation = "source-over";

      // Hanging vintage mic: cord from the top, swaying with the voice.
      const sway = Math.sin(t * 1.3) * (0.6 + L * 3);
      const mx = w * 0.33 + sway;
      const my = h * 0.36;
      const s = Math.min(w, h) / 520;
      ctx.strokeStyle = "#cdb69e";
      ctx.lineWidth = 3 * s;
      ctx.beginPath();
      ctx.moveTo(w * 0.33, 0);
      ctx.lineTo(mx, my - 70 * s);
      ctx.stroke();
      // XLR barrel + yoke
      ctx.fillStyle = "#3c2a21";
      ctx.fillRect(mx - 6 * s, my - 72 * s, 12 * s, 26 * s);
      ctx.fillStyle = "#9a8875";
      ctx.fillRect(mx - 9 * s, my - 48 * s, 18 * s, 10 * s);
      // Body: rounded capsule with a grille
      const bw = 44 * s;
      const bh = 70 * s;
      const body = ctx.createLinearGradient(mx - bw / 2, 0, mx + bw / 2, 0);
      body.addColorStop(0, "#534133");
      body.addColorStop(0.35, "#cdb69e");
      body.addColorStop(0.6, "#8a7765");
      body.addColorStop(1, "#3c2a21");
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.roundRect(mx - bw / 2, my - 38 * s, bw, bh, 18 * s);
      ctx.fill();
      ctx.strokeStyle = "rgba(34,27,23,0.75)";
      ctx.lineWidth = 2.2 * s;
      for (let k = 0; k < 9; k++) {
        const yy = my - 26 * s + k * 5.5 * s;
        ctx.beginPath();
        ctx.moveTo(mx - bw / 2 + 6 * s, yy);
        ctx.lineTo(mx + bw / 2 - 6 * s, yy);
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(255,245,230,0.35)";
      ctx.fillRect(mx - bw / 2 + 8 * s, my - 34 * s, 4 * s, bh - 10 * s);

      // Singer.
      const img = toned.current;
      if (img) {
        const ih = h * 0.82;
        const iw = (img.width / img.height) * ih;
        const ix = Math.min(w - iw * 0.85, w * 0.42);
        ctx.shadowColor = "rgba(0,0,0,0.45)";
        ctx.shadowBlur = 40;
        ctx.drawImage(img, ix, h - ih, iw, ih);
        ctx.shadowBlur = 0;
      } else {
        ctx.fillStyle = "rgba(242,230,216,0.55)";
        ctx.font = `500 ${Math.round(14 * Math.max(1, s))}px Jost, sans-serif`;
        ctx.textAlign = "right";
        ctx.fillText("Add your photo to step on stage", w - 24, h - 28);
      }

      // Name plate.
      if (nameRef.current) {
        ctx.fillStyle = "#f2e6d8";
        ctx.textAlign = "left";
        ctx.font = `500 ${Math.round(34 * Math.max(0.8, s))}px "Cormorant Garamond", Georgia, serif`;
        ctx.fillText(nameRef.current, 24, h - 30);
      }

      if (!reduce) raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [ref, level]);

  return <canvas ref={ref} className="h-full w-full" aria-label="Your karaoke stage" role="img" />;
}
