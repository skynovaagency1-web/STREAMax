/**
 * Rain on a window, drawn over the liquid scene (after the user's "drops on the screen" idea and
 * their iridescent-drop references). Drops cling to the glass, refract the scene behind them
 * (each one is a small lens: the image inside is magnified and flipped), then grow heavy and slide
 * down, leaving a trail of droplets and swallowing the ones in their way. The bass sets drops off
 * and lands new ones; mids make them run faster.
 */
type Drop = {
  x: number; y: number; r: number;
  vy: number; vx: number; sliding: boolean;
  born: number; trail: number; seed: number; dead?: boolean;
};

export function mountRain(
  overlay: HTMLCanvasElement,
  source: HTMLCanvasElement,
  getLevels: () => [number, number, number],
  opts: { reduce: boolean; startAt: number },
) {
  const ctx = overlay.getContext("2d")!;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  let w = 0;
  let h = 0;
  let big: Drop[] = [];
  let small: Drop[] = [];
  const rnd = (a: number, b: number) => a + Math.random() * (b - a);

  // Pre-rendered sprite for the tiny droplets (too small to need real refraction).
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = 32;
  {
    const s = sprite.getContext("2d")!;
    const g = s.createRadialGradient(13, 12, 1, 16, 16, 15);
    g.addColorStop(0, "rgba(255,252,246,0.95)");
    g.addColorStop(0.35, "rgba(242,230,216,0.25)");
    g.addColorStop(0.8, "rgba(83,65,51,0.18)");
    g.addColorStop(1, "rgba(83,65,51,0)");
    s.fillStyle = g;
    s.beginPath();
    s.arc(16, 16, 15, 0, Math.PI * 2);
    s.fill();
  }

  const newBig = (y?: number): Drop => ({
    x: rnd(0, w), y: y ?? rnd(0, h), r: rnd(5, 15) * Math.min(1.25, Math.max(0.7, w / 1200)),
    vy: 0, vx: 0, sliding: false, born: performance.now(), trail: 0, seed: Math.random() * 1000,
  });
  const newSmall = (x = rnd(0, w), y = rnd(0, h), r = rnd(0.8, 3.2)): Drop => ({
    x, y, r, vy: 0, vx: 0, sliding: false, born: performance.now(), trail: 0, seed: Math.random(),
  });

  const fit = () => {
    w = overlay.clientWidth;
    h = overlay.clientHeight;
    overlay.width = Math.round(w * dpr);
    overlay.height = Math.round(h * dpr);
    const area = (w * h) / (1280 * 800);
    big = Array.from({ length: Math.round(46 * Math.max(0.45, area)) }, () => newBig());
    small = Array.from({ length: Math.round(420 * Math.max(0.4, area)) }, () => newSmall());
  };
  fit();
  const ro = new ResizeObserver(fit);
  ro.observe(overlay);

  let last = performance.now();
  let prevBass = 0;
  let cooldown = 0;

  const lens = (d: Drop, now: number) => {
    const age = Math.min(1, (now - d.born) / 260);
    const rx = d.r * (d.sliding ? 0.86 : 1) * (0.4 + 0.6 * age);
    const ry = d.r * (d.sliding ? 1.22 : 1.06) * (0.4 + 0.6 * age);
    const sx = source.width / w;
    const sy = source.height / h;
    // Lens: sample a wider patch around the drop and draw it upside down inside it.
    const zoom = 3.2;
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(d.x, d.y, rx, ry, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.translate(d.x, d.y);
    ctx.scale(1, -1);
    const pw = rx * zoom;
    const ph = ry * zoom;
    try {
      ctx.drawImage(source, (d.x - pw) * sx, (d.y - ph) * sy, pw * 2 * sx, ph * 2 * sy, -rx, -ry, rx * 2, ry * 2);
    } catch {}
    ctx.restore();

    // Rim: darker lower edge (the drop's thickness), bright crescent top-left, faint iridescence.
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(d.x, d.y, rx, ry, 0, 0, Math.PI * 2);
    const rim = ctx.createRadialGradient(d.x - rx * 0.2, d.y - ry * 0.3, Math.min(rx, ry) * 0.2, d.x, d.y, Math.max(rx, ry));
    rim.addColorStop(0, "rgba(255,255,255,0)");
    rim.addColorStop(0.72, "rgba(255,255,255,0)");
    rim.addColorStop(0.9, "rgba(60,42,33,0.22)");
    rim.addColorStop(1, "rgba(34,27,23,0.5)");
    ctx.fillStyle = rim;
    ctx.fill();
    if (d.r > 7) {
      const ir = ctx.createConicGradient(d.seed, d.x, d.y);
      ["rgba(255,170,200,0.10)", "rgba(170,220,255,0.10)", "rgba(255,240,170,0.10)", "rgba(200,170,255,0.10)", "rgba(255,170,200,0.10)"].forEach((c, i) =>
        ir.addColorStop(i / 4, c),
      );
      ctx.globalCompositeOperation = "screen";
      ctx.fillStyle = ir;
      ctx.fill();
      ctx.globalCompositeOperation = "source-over";
    }
    // Bright lower caustic (light focused through the drop) and specular highlight.
    ctx.beginPath();
    ctx.ellipse(d.x + rx * 0.1, d.y + ry * 0.55, rx * 0.5, ry * 0.18, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,250,240,0.28)";
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(d.x - rx * 0.38, d.y - ry * 0.42, rx * 0.22, ry * 0.13, -0.6, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.shadowColor = "rgba(255,255,255,0.9)";
    ctx.shadowBlur = rx * 0.4;
    ctx.fill();
    ctx.restore();
  };

  const draw = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const [bass, mid] = getLevels();
    const live = !opts.reduce && now - opts.startAt > 500;

    if (live) {
      // A bass hit sets heavy drops off and lands fresh ones on the glass.
      cooldown -= dt;
      const hit = bass > 0.62 && bass - prevBass > 0.08 && cooldown <= 0;
      prevBass = bass;
      if (hit) {
        cooldown = 0.18;
        const still = big.filter((d) => !d.sliding && d.r > 8);
        for (let i = 0; i < 1 + Math.round(bass * 2) && still.length; i++) {
          const d = still.splice(Math.floor(Math.random() * still.length), 1)[0];
          d.sliding = true;
          d.vy = rnd(40, 90);
        }
        for (let i = 0; i < 3; i++) big.push(newBig());
        for (let i = 0; i < 12; i++) small.push(newSmall());
      }
      // Steady light rain.
      if (Math.random() < dt * (1.2 + mid * 3)) big.push(newBig());
      if (Math.random() < dt * 14) small.push(newSmall());

      for (const d of big) {
        if (!d.sliding) {
          // Heavier drops occasionally let go by themselves.
          if (d.r > 12 && Math.random() < dt * 0.08) {
            d.sliding = true;
            d.vy = rnd(30, 70);
          }
          continue;
        }
        const g = 220 + d.r * 18 + mid * 160;
        // Glass friction: drops stutter, speed up and slow down, and wander sideways.
        const stick = 0.6 + 0.4 * Math.sin(now / 90 + d.seed);
        d.vy = Math.min(520, d.vy + g * dt * stick - d.vy * 1.2 * dt);
        d.vx = Math.sin(now / 400 + d.seed) * 10;
        const ny = d.y + d.vy * dt;
        d.x += d.vx * dt;
        // Trail of droplets left behind.
        d.trail += ny - d.y;
        while (d.trail > d.r * 1.4) {
          d.trail -= d.r * 1.4;
          if (Math.random() < 0.7) small.push(newSmall(d.x + rnd(-d.r * 0.3, d.r * 0.3), d.y - rnd(0, d.r), rnd(0.8, d.r * 0.22)));
          d.r = Math.max(4, d.r - 0.12);
        }
        d.y = ny;
        if (d.y - d.r > h) d.dead = true;
      }
      // Sliding drops swallow what they meet and grow.
      for (const d of big) {
        if (!d.sliding || d.dead) continue;
        for (const s of small) {
          if (!s.dead && Math.abs(s.x - d.x) < d.r && s.y > d.y - d.r * 2 && s.y < d.y + d.r) s.dead = true;
        }
        for (const o of big) {
          if (o !== d && !o.dead && !o.sliding && Math.abs(o.x - d.x) < d.r + o.r * 0.6 && Math.abs(o.y - d.y) < d.r + o.r) {
            o.dead = true;
            d.r = Math.min(24, Math.sqrt(d.r * d.r + o.r * o.r));
          }
        }
      }
      big = big.filter((d) => !d.dead);
      small = small.filter((d) => !d.dead);
      const maxBig = Math.round(70 * Math.max(0.45, (w * h) / (1280 * 800)));
      if (big.length > maxBig) big.splice(0, big.length - maxBig);
      if (small.length > 700) small.splice(0, small.length - 700);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    for (const s of small) {
      const a = Math.min(1, (now - s.born) / 200);
      const r = s.r * (0.5 + 0.5 * a);
      ctx.drawImage(sprite, s.x - r, s.y - r, r * 2, r * 2);
    }
    // Faint wet streak above each sliding drop.
    for (const d of big) {
      if (!d.sliding) continue;
      const g = ctx.createLinearGradient(0, d.y - d.r * 8, 0, d.y);
      g.addColorStop(0, "rgba(242,230,216,0)");
      g.addColorStop(1, "rgba(242,230,216,0.10)");
      ctx.fillStyle = g;
      ctx.fillRect(d.x - d.r * 0.35, d.y - d.r * 8, d.r * 0.7, d.r * 8);
    }
    for (const d of big) lens(d, now);
  };

  return {
    draw,
    stop: () => ro.disconnect(),
  };
}
