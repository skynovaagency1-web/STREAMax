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
    x.fillStyle = "rgba(138,119,101,0.12)";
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
        // Stand-in singer: a sculpted clay figure facing the mic, singing with the voice level.
        standIn(ctx, w, h, mx, my, t, L, reduce);
        ctx.fillStyle = "rgba(242,230,216,0.6)";
        ctx.font = `500 ${Math.round(12 * Math.max(1, s))}px Jost, sans-serif`;
        ctx.textAlign = "right";
        ctx.fillText("Add your photo to take its place", w - 20, 28);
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

/**
 * Stand-in singer (after the user's studio reference): a man in a cap and hoodie, arms crossed,
 * chin up towards the hanging mic. Drawn in the Davimax sand palette, shaded like a lit sculpture.
 */
function standIn(ctx: CanvasRenderingContext2D, w: number, h: number, mx: number, _my: number, t: number, L: number, still: boolean) {
  const S = Math.min(w * 0.9, h) / 520;
  const breathe = still ? 0 : Math.sin(t * 1.6) * 2 * S;
  const bob = still ? 0 : Math.sin(t * 3.1) * L * 5 * S;
  const cx = Math.min(w * 0.62, mx + 140 * S);
  const base = h;
  const skin = "#7a6352", skinLit = "#a88d76", skinDark = "#4a382d";
  const cloth = "#1c1613", clothLit = "#3c2f27", rim = "rgba(242,230,216,";

  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.5)";
  ctx.shadowBlur = 40 * S;

  // Hoodie body, leaning back a little.
  const sy = base - 190 * S + breathe;
  const body = ctx.createLinearGradient(cx - 150 * S, 0, cx + 160 * S, 0);
  body.addColorStop(0, clothLit);
  body.addColorStop(0.5, cloth);
  body.addColorStop(1, "#120e0c");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(cx - 120 * S, base);
  ctx.bezierCurveTo(cx - 150 * S, sy + 90 * S, cx - 110 * S, sy + 10 * S, cx - 30 * S, sy - 10 * S);
  ctx.lineTo(cx + 60 * S, sy - 20 * S);
  ctx.bezierCurveTo(cx + 140 * S, sy, cx + 170 * S, sy + 90 * S, cx + 150 * S, base);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;

  // Hood folded behind the neck.
  ctx.fillStyle = "#2a211c";
  ctx.beginPath();
  ctx.moveTo(cx + 10 * S, sy - 14 * S);
  ctx.bezierCurveTo(cx + 40 * S, sy - 50 * S, cx + 105 * S, sy - 45 * S, cx + 110 * S, sy + 10 * S);
  ctx.bezierCurveTo(cx + 110 * S, sy + 60 * S, cx + 70 * S, sy + 40 * S, cx + 60 * S, sy + 10 * S);
  ctx.closePath();
  ctx.fill();

  // Crossed arms across the chest.
  const ay = sy + 85 * S;
  const arm = (x0: number, y0: number, x1: number, y1: number, wid: number, shade: string) => {
    ctx.strokeStyle = shade;
    ctx.lineWidth = wid * S;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + 18 * S, x1, y1);
    ctx.stroke();
  };
  arm(cx + 90 * S, ay - 20 * S, cx - 95 * S, ay + 10 * S, 52, "#2a211c");
  arm(cx - 100 * S, ay - 30 * S, cx + 70 * S, ay + 20 * S, 50, "#33281f");
  // Hand resting on the upper arm.
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(cx - 70 * S, ay - 32 * S, 22 * S, 14 * S, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = skinLit;
  for (let k = 0; k < 3; k++) {
    ctx.beginPath();
    ctx.ellipse(cx - 86 * S + k * 9 * S, ay - 38 * S, 4 * S, 6 * S, -0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Small chest logo, like a brand mark.
  ctx.fillStyle = "#cdb69e";
  ctx.font = `500 ${Math.round(11 * S)}px Jost, sans-serif`;
  ctx.textAlign = "left";
  ctx.fillText("davimax", cx - 30 * S, sy + 40 * S);

  // Neck.
  const ny = sy - 12 * S;
  const neck = ctx.createLinearGradient(cx - 30 * S, 0, cx + 40 * S, 0);
  neck.addColorStop(0, skinLit);
  neck.addColorStop(1, skinDark);
  ctx.fillStyle = neck;
  ctx.beginPath();
  ctx.moveTo(cx - 28 * S, ny + 6 * S);
  ctx.quadraticCurveTo(cx - 26 * S, ny - 30 * S, cx - 20 * S, ny - 55 * S + bob);
  ctx.lineTo(cx + 34 * S, ny - 50 * S + bob);
  ctx.quadraticCurveTo(cx + 38 * S, ny - 20 * S, cx + 42 * S, ny + 6 * S);
  ctx.closePath();
  ctx.fill();

  // Head, chin up towards the mic.
  const hx = cx - 4 * S, hy = ny - 110 * S + bob;
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(0.24 + L * 0.06);
  const head = ctx.createRadialGradient(-35 * S, -10 * S, 4 * S, 0, 0, 90 * S);
  head.addColorStop(0, skinLit);
  head.addColorStop(0.55, skin);
  head.addColorStop(1, skinDark);
  ctx.fillStyle = head;
  ctx.beginPath();
  ctx.moveTo(30 * S, -66 * S);
  ctx.bezierCurveTo(-20 * S, -84 * S, -60 * S, -56 * S, -62 * S, -18 * S);
  ctx.quadraticCurveTo(-80 * S, 4 * S, -65 * S, 10 * S); // nose
  ctx.quadraticCurveTo(-63 * S, 22 * S, -61 * S, 26 * S); // lips
  ctx.quadraticCurveTo(-60 * S, 44 * S, -48 * S, 56 * S); // chin
  ctx.bezierCurveTo(-20 * S, 76 * S, 30 * S, 70 * S, 52 * S, 40 * S);
  ctx.bezierCurveTo(78 * S, 6 * S, 76 * S, -50 * S, 30 * S, -66 * S);
  ctx.fill();
  // Full beard along the jaw and chin, moustache above the lips.
  ctx.fillStyle = "#17110e";
  ctx.beginPath();
  ctx.moveTo(-60 * S, 20 * S);
  ctx.quadraticCurveTo(-52 * S, 16 * S, -40 * S, 20 * S);
  ctx.quadraticCurveTo(-14 * S, 30 * S, 22 * S, 24 * S);
  ctx.quadraticCurveTo(36 * S, 40 * S, 30 * S, 50 * S);
  ctx.bezierCurveTo(6 * S, 74 * S, -36 * S, 78 * S, -54 * S, 60 * S);
  ctx.quadraticCurveTo(-66 * S, 44 * S, -60 * S, 20 * S);
  ctx.fill();
  // Mouth opens with the voice.
  ctx.fillStyle = "#0e0a08";
  ctx.beginPath();
  ctx.ellipse(-58 * S, 30 * S, 6 * S, ((3 + L * 14) * S) / 2, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#5c4335";
  ctx.beginPath();
  ctx.ellipse(-60 * S, 26 * S - ((3 + L * 14) * S) / 2, 5 * S, 2.5 * S, 0.2, 0, Math.PI * 2);
  ctx.fill();
  // Eye looking up at the mic, and brow.
  ctx.fillStyle = "#efe3d4";
  ctx.beginPath();
  ctx.ellipse(-40 * S, -14 * S, 7 * S, 4 * S, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#17110e";
  ctx.beginPath();
  ctx.arc(-44 * S, -15 * S, 3 * S, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#17110e";
  ctx.lineWidth = 3 * S;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-54 * S, -28 * S);
  ctx.quadraticCurveTo(-40 * S, -34 * S, -26 * S, -28 * S);
  ctx.stroke();
  // Ear.
  ctx.fillStyle = skinDark;
  ctx.beginPath();
  ctx.ellipse(22 * S, 0, 10 * S, 16 * S, 0.2, 0, Math.PI * 2);
  ctx.fill();
  // Cap: crown and a brim pointing forward-up.
  const cap = ctx.createLinearGradient(-40 * S, -100 * S, 60 * S, -20 * S);
  cap.addColorStop(0, "#3c2f27");
  cap.addColorStop(0.5, "#1c1613");
  cap.addColorStop(1, "#0e0a08");
  ctx.fillStyle = cap;
  ctx.beginPath();
  ctx.moveTo(-50 * S, -40 * S);
  ctx.bezierCurveTo(-56 * S, -96 * S, 40 * S, -112 * S, 72 * S, -50 * S);
  ctx.quadraticCurveTo(76 * S, -26 * S, 66 * S, -14 * S);
  ctx.quadraticCurveTo(10 * S, -46 * S, -50 * S, -40 * S);
  ctx.fill();
  ctx.fillStyle = "#120e0c";
  ctx.beginPath();
  ctx.moveTo(-46 * S, -44 * S);
  ctx.quadraticCurveTo(-86 * S, -52 * S, -104 * S, -40 * S);
  ctx.quadraticCurveTo(-84 * S, -32 * S, -44 * S, -34 * S);
  ctx.closePath();
  ctx.fill();
  // Rim light down the profile, catching the smoke glow.
  ctx.strokeStyle = `${rim}${0.4 + L * 0.3})`;
  ctx.lineWidth = 2 * S;
  ctx.beginPath();
  ctx.moveTo(-104 * S, -41 * S);
  ctx.quadraticCurveTo(-84 * S, -51 * S, -50 * S, -44 * S);
  ctx.moveTo(-62 * S, -18 * S);
  ctx.quadraticCurveTo(-80 * S, 4 * S, -65 * S, 10 * S);
  ctx.stroke();
  ctx.restore();

  // Rim light along the hoodie's front edge.
  ctx.strokeStyle = `${rim}0.25)`;
  ctx.lineWidth = 2 * S;
  ctx.beginPath();
  ctx.moveTo(cx - 120 * S, base);
  ctx.bezierCurveTo(cx - 150 * S, sy + 90 * S, cx - 110 * S, sy + 10 * S, cx - 30 * S, sy - 10 * S);
  ctx.stroke();

  // Sound rings from the mouth while singing.
  if (L > 0.05) {
    ctx.strokeStyle = `${rim}${Math.min(0.5, L)})`;
    ctx.lineWidth = 1.5 * S;
    for (let k = 0; k < 3; k++) {
      const r = ((t * 40 + k * 18) % 54) * S + 8 * S;
      ctx.beginPath();
      ctx.arc(hx - 66 * S, hy - 4 * S, r, Math.PI * 0.75, Math.PI * 1.15);
      ctx.stroke();
    }
  }
  ctx.restore();
}
