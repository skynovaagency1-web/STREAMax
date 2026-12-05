/**
 * Target shapes for the "Dance" now-playing scene: a man and a lady slowly waltzing on top of a
 * grand piano, written straight into the particle target texture each frame (x, y, z, brightness).
 * Everything is built from simple capsules so it stays light enough to animate on the CPU.
 */
type V = [number, number, number];
type Cap = { a: V; b: V; r0: number; r1: number; lum: number; swirl?: boolean };

const TILT = 0.2; // tip the world toward the camera so the piano top reads

function polyContains(poly: [number, number][], x: number, z: number) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i];
    const [xj, zj] = poly[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

export function makeCouple(N: number) {
  const TOP = -0.2; // piano lid height (dancers' floor)
  const FLOOR = -1.25;
  // Grand piano lid seen from above: keyboard edge on the left, bentside curving to the tail.
  const outline: [number, number][] = [
    [-1.3, -0.6], [1.35, -0.6], [1.48, -0.45], [1.35, -0.2], [0.7, 0.05], [0.15, 0.33], [-0.3, 0.6], [-1.3, 0.6],
  ];
  const nPiano = Math.floor(N * 0.32);
  const nDust = Math.floor(N * 0.05);
  const nDancers = N - nPiano - nDust;

  // ---- Static piano points ----
  const piano = new Float32Array(nPiano * 4);
  const rnd = () => Math.random();
  const perim: { a: [number, number]; b: [number, number]; len: number }[] = outline.map((a, i) => {
    const b = outline[(i + 1) % outline.length];
    return { a, b, len: Math.hypot(b[0] - a[0], b[1] - a[1]) };
  });
  const perimLen = perim.reduce((s, e) => s + e.len, 0);
  for (let i = 0; i < nPiano; i++) {
    const k = rnd();
    let x = 0, y = 0, z = 0, L = 0.5;
    if (k < 0.42) {
      // lid surface
      do {
        x = -1.3 + rnd() * 2.8;
        z = -0.6 + rnd() * 1.2;
      } while (!polyContains(outline, x, z));
      y = TOP;
      L = 0.45 + 0.25 * rnd();
    } else if (k < 0.72) {
      // case sides
      let d = rnd() * perimLen;
      let e = perim[0];
      for (const q of perim) {
        if (d <= q.len) { e = q; break; }
        d -= q.len;
      }
      const f = d / e.len;
      x = e.a[0] + (e.b[0] - e.a[0]) * f;
      z = e.a[1] + (e.b[1] - e.a[1]) * f;
      y = TOP - rnd() * 0.34;
      L = 0.35 + 0.3 * rnd();
    } else if (k < 0.86) {
      // keyboard: alternating white / black keys
      x = -1.62 + rnd() * 0.32;
      z = -0.56 + rnd() * 1.12;
      y = TOP - 0.17 + rnd() * 0.03;
      const key = Math.floor((z + 0.56) / 0.032);
      L = key % 7 === 2 || key % 7 === 5 ? 0.12 : 0.95;
    } else {
      // three legs and the pedal lyre
      const legs: [number, number][] = [[-1.18, -0.48], [-1.18, 0.48], [1.15, -0.45]];
      const lyre = rnd() < 0.15;
      const [lx, lz] = lyre ? [-1.15, 0] : legs[Math.floor(rnd() * 3)];
      const a = rnd() * Math.PI * 2;
      const r = lyre ? 0.035 : 0.06 * (1 - rnd() * 0.2);
      y = lyre ? FLOOR + rnd() * 0.75 : TOP - 0.34 - rnd() * (TOP - 0.34 - FLOOR);
      x = lx + Math.cos(a) * r;
      z = lz + Math.sin(a) * r;
      L = 0.5;
    }
    piano[i * 4] = x;
    piano[i * 4 + 1] = y;
    piano[i * 4 + 2] = z;
    piano[i * 4 + 3] = L;
  }

  // ---- Dancers: capsules rebuilt every frame ----
  const add = (o: V, x: number, y: number, z: number): V => [o[0] + x, o[1] + y, o[2] + z];
  const pose = (t: number, bass: number): Cap[] => {
    const beat = t * (66 / 60);
    const bar = (beat % 3) / 3;
    const rise = 0.035 * Math.sin(Math.PI * bar);
    const s = Math.sin(2 * Math.PI * bar);
    const o: V = [0, rise, 0];
    const J = add(o, 0.0, 1.5, 0.42);
    const caps: Cap[] = [];
    // Man (left, facing +x)
    const mP = add(o, -0.16, 0.95, 0), mN = add(o, -0.15, 1.5, 0);
    caps.push({ a: mP, b: mN, r0: 0.13, r1: 0.16, lum: 0.75 });
    caps.push({ a: add(o, -0.13, 1.66, 0), b: add(o, -0.13, 1.67, 0), r0: 0.105, r1: 0.105, lum: 1 });
    for (const side of [1, -1]) {
      const hip = add(o, -0.16, 0.95, 0.09 * side);
      const foot: V = [-0.16 + 0.13 * s * side, 0, 0.1 * side];
      const knee: V = [(hip[0] + foot[0]) / 2 + 0.04, 0.5 + rise * 0.5, 0.095 * side];
      caps.push({ a: hip, b: knee, r0: 0.075, r1: 0.065, lum: 0.7 });
      caps.push({ a: knee, b: foot, r0: 0.062, r1: 0.05, lum: 0.7 });
    }
    const mls = add(o, -0.15, 1.42, 0.17), mrs = add(o, -0.15, 1.42, -0.17);
    const mle = add(o, -0.08, 1.36, 0.36);
    caps.push({ a: mls, b: mle, r0: 0.05, r1: 0.045, lum: 0.75 }, { a: mle, b: J, r0: 0.045, r1: 0.035, lum: 0.8 });
    const mre = add(o, 0.02, 1.3, -0.22), back = add(o, 0.22, 1.22, -0.1);
    caps.push({ a: mrs, b: mre, r0: 0.05, r1: 0.045, lum: 0.75 }, { a: mre, b: back, r0: 0.045, r1: 0.035, lum: 0.8 });
    // Lady (right, facing -x)
    const lP = add(o, 0.16, 0.95, 0), lN = add(o, 0.15, 1.44, 0);
    caps.push({ a: lP, b: lN, r0: 0.1, r1: 0.12, lum: 0.85 });
    caps.push({ a: add(o, 0.13, 1.6, 0), b: add(o, 0.13, 1.61, 0), r0: 0.095, r1: 0.095, lum: 1 });
    caps.push({ a: add(o, 0.21, 1.67, 0), b: add(o, 0.21, 1.68, 0), r0: 0.06, r1: 0.06, lum: 0.9 });
    // Dress flares with the turn and the bass.
    caps.push({ a: add(o, 0.16, 0.95, 0), b: [0.13, 0.03, 0], r0: 0.11, r1: 0.42 + bass * 0.06, lum: 0.9, swirl: true });
    const lrs = add(o, 0.15, 1.36, 0.14), lls = add(o, 0.15, 1.36, -0.14);
    const lre = add(o, 0.08, 1.42, 0.34), lle = add(o, 0.04, 1.38, -0.2);
    caps.push({ a: lrs, b: lre, r0: 0.04, r1: 0.035, lum: 0.9 }, { a: lre, b: J, r0: 0.035, r1: 0.03, lum: 0.95 });
    caps.push({ a: lls, b: lle, r0: 0.04, r1: 0.035, lum: 0.9 }, { a: lle, b: add(o, -0.12, 1.43, -0.15), r0: 0.035, r1: 0.03, lum: 0.95 });
    return caps;
  };

  // Fixed share of particles per capsule (by surface area), and fixed random coordinates per particle.
  const first = pose(0, 0);
  const area = first.map((c) => Math.hypot(c.b[0] - c.a[0], c.b[1] - c.a[1], c.b[2] - c.a[2]) * (c.r0 + c.r1) + (c.r0 + c.r1) * 0.15);
  const total = area.reduce((s, a) => s + a, 0);
  const owner = new Uint16Array(nDancers);
  let i0 = 0;
  first.forEach((_, ci) => {
    const n = ci === first.length - 1 ? nDancers - i0 : Math.round((area[ci] / total) * nDancers);
    for (let k = 0; k < n && i0 < nDancers; k++) owner[i0++] = ci;
  });
  const U = new Float32Array(nDancers), PH = new Float32Array(nDancers), RR = new Float32Array(nDancers);
  for (let i = 0; i < nDancers; i++) {
    U[i] = rnd() * 1.1 - 0.05;
    PH[i] = rnd() * Math.PI * 2;
    RR[i] = 0.82 + 0.18 * Math.sqrt(rnd());
  }
  const dust = new Float32Array(nDust * 4);
  for (let i = 0; i < nDust; i++) {
    dust[i * 4] = (rnd() - 0.5) * 4.2;
    dust[i * 4 + 1] = FLOOR + rnd() * 3.6;
    dust[i * 4 + 2] = (rnd() - 0.5) * 1.6;
    dust[i * 4 + 3] = 0.04 + rnd() * 0.05;
  }

  const c = Math.cos(TILT), sn = Math.sin(TILT);
  const put = (out: Float32Array, j: number, x: number, y: number, z: number, L: number) => {
    out[j * 4] = x;
    out[j * 4 + 1] = y * c - z * sn;
    out[j * 4 + 2] = y * sn + z * c;
    out[j * 4 + 3] = L;
  };

  /** Write every particle's target for time t (seconds) into out (RGBA float texture data). */
  const update = (t: number, bass: number, out: Float32Array) => {
    let j = 0;
    for (let i = 0; i < nPiano; i++, j++) put(out, j, piano[i * 4], piano[i * 4 + 1], piano[i * 4 + 2], piano[i * 4 + 3]);
    const caps = pose(t, bass);
    // Orthonormal ring basis per capsule so arms are tubes, not discs.
    const basis = caps.map((cp) => {
      let dx = cp.b[0] - cp.a[0], dy = cp.b[1] - cp.a[1], dz = cp.b[2] - cp.a[2];
      const l = Math.hypot(dx, dy, dz) || 1;
      dx /= l; dy /= l; dz /= l;
      // helper axis: x for near-vertical limbs, y otherwise
      const [hx, hy, hz] = Math.abs(dy) > 0.8 ? [1, 0, 0] : [0, 1, 0];
      let n1x = dy * hz - dz * hy, n1y = dz * hx - dx * hz, n1z = dx * hy - dy * hx;
      const m = Math.hypot(n1x, n1y, n1z) || 1;
      n1x /= m; n1y /= m; n1z /= m;
      return [n1x, n1y, n1z, dy * n1z - dz * n1y, dz * n1x - dx * n1z, dx * n1y - dy * n1x];
    });
    // The couple turns slowly as one, travelling along the lid.
    const th = t * 0.5;
    const ct = Math.cos(th), st = Math.sin(th);
    const cx = Math.sin(t * 0.22) * 0.55, cz0 = Math.cos(t * 0.22) * 0.12;
    const spin = 0.12 + bass * 0.1;
    for (let i = 0; i < nDancers; i++, j++) {
      const cp = caps[owner[i]];
      const u = U[i];
      const ax = cp.a[0] + (cp.b[0] - cp.a[0]) * u;
      const ay = cp.a[1] + (cp.b[1] - cp.a[1]) * u;
      const az = cp.a[2] + (cp.b[2] - cp.a[2]) * u;
      let r = (cp.r0 + (cp.r1 - cp.r0) * Math.min(1, Math.max(0, u))) * RR[i];
      const ph = PH[i];
      if (cp.swirl) r *= 1 + Math.pow(Math.max(0, u), 2) * (Math.sin(ph * 3 + t * 2.2) * 0.12 + spin);
      if (Math.abs(cp.b[1] - cp.a[1]) < 0.05 && Math.abs(cp.b[0] - cp.a[0]) < 0.05) {
        // heads and the bun: a sphere
        const cz = Math.min(1, Math.max(-1, u * 2 - 1));
        const sz = Math.sqrt(1 - cz * cz);
        let hx = cp.a[0] + Math.cos(ph) * sz * r;
        let hz = cp.a[2] + Math.sin(ph) * sz * r;
        const hy = cp.a[1] + cz * r * 1.15;
        const rx = hx * ct - hz * st;
        hz = hx * st + hz * ct;
        hx = rx;
        put(out, j, hx + cx, hy + TOP, hz + cz0, cp.lum);
        continue;
      }
      const B = basis[owner[i]];
      const cph = Math.cos(ph) * r, sph = Math.sin(ph) * r;
      let x = ax + B[0] * cph + B[3] * sph;
      const y = ay + B[1] * cph + B[4] * sph;
      let z = az + B[2] * cph + B[5] * sph;
      if (cp.swirl) x -= Math.pow(Math.max(0, u), 2) * 0.06; // hem trails the turn
      const rx = x * ct - z * st;
      z = x * st + z * ct;
      x = rx;
      put(out, j, x + cx, y + TOP, z + cz0, cp.lum * (0.85 + 0.15 * Math.cos(ph)));
    }
    for (let i = 0; i < nDust; i++, j++) put(out, j, dust[i * 4], dust[i * 4 + 1], dust[i * 4 + 2], dust[i * 4 + 3]);
  };
  return { update };
}
