/**
 * Target shapes for the "Dance" now-playing scene: a man and a lady slowly waltzing on top of a
 * grand piano, written straight into the particle target texture each frame (x, y, z, brightness).
 * Everything is built from simple capsules so it stays light enough to animate on the CPU.
 */
type V = [number, number, number];
/** A body part: a tube from a to b whose radius follows a profile; or a sphere when `ball` is set. */
type Cap = {
  a: V; b: V; r0: number; r1: number; lum: number;
  prof?: [number, number][]; // [u, radius] knots, overrides r0/r1
  depth?: number; // front-to-back squash of the cross-section
  gown?: boolean; ball?: boolean; elong?: number;
};

const TILT = 0.2;
const SC = 1.22; // dancer scale // tip the world toward the camera so the piano top reads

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
  const TOP = -0.32; // piano lid height (dancers' floor)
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
  const ball = (c: V, r: number, lum: number, elong = 1): Cap => ({ a: c, b: c, r0: r, r1: r, lum, ball: true, elong });
  const tube = (a: V, b: V, r0: number, r1: number, lum: number, more: Partial<Cap> = {}): Cap => ({ a, b, r0, r1, lum, ...more });
  /** Two-bone limb with a bent middle joint. */
  const limb = (caps: Cap[], a: V, mid: V, b: V, r: [number, number, number], lum: number, hand?: number) => {
    caps.push(tube(a, mid, r[0], r[1], lum), tube(mid, b, r[1], r[2], lum));
    if (hand) caps.push(ball(b, hand, Math.min(1, lum + 0.15), 1.2));
  };

  const pose = (t: number, bass: number): Cap[] => {
    // Slow waltz: 66 bpm, 3 beats a bar, rise and fall on each bar.
    const beat = t * (66 / 60);
    const bar = (beat % 3) / 3;
    const rise = 0.035 * Math.sin(Math.PI * bar);
    const s = Math.sin(2 * Math.PI * bar);
    const k2 = 0.5 + 0.5 * Math.cos(2 * Math.PI * bar); // knee bend
    const o: V = [0, rise, 0];
    const J = add(o, 0.0, 1.47, 0.4); // joined hands, raised to the side
    const caps: Cap[] = [];

    // ---- Man: tailored jacket, trousers, faces +x ----
    const mHip = add(o, -0.16, 0.92, 0), mSh = add(o, -0.155, 1.47, 0);
    caps.push(tube(mHip, mSh, 0, 0, 0.62, { prof: [[0, 0.16], [0.2, 0.15], [0.55, 0.16], [0.86, 0.205], [1, 0.13]], depth: 0.6 }));
    caps.push(tube(add(o, -0.155, 1.48, 0), add(o, -0.15, 1.57, 0), 0.052, 0.048, 0.8)); // neck
    caps.push(ball(add(o, -0.14, 1.67, -0.03), 0.098, 0.95, 1.2)); // head, looking over her shoulder
    caps.push(ball(add(o, -0.155, 1.72, -0.035), 0.09, 0.35, 0.9)); // hair
    for (const side of [1, -1]) {
      const hip = add(o, -0.16, 0.9, 0.085 * side);
      const fwd = 0.14 * s * side;
      const foot: V = [-0.16 + fwd, 0.04, 0.1 * side];
      const knee: V = [(hip[0] + foot[0]) / 2 + 0.03 + 0.04 * k2, 0.48 + rise * 0.6 - 0.02 * k2, 0.095 * side];
      limb(caps, hip, knee, foot, [0.085, 0.062, 0.048], 0.58);
      caps.push(tube(foot, [foot[0] + 0.11, 0.025, foot[2]], 0.04, 0.035, 0.75)); // polished shoe
    }
    const mls = add(o, -0.15, 1.43, 0.19), mrs = add(o, -0.15, 1.43, -0.19);
    limb(caps, mls, add(o, -0.1, 1.3, 0.36), J, [0.058, 0.048, 0.04], 0.62, 0.04);
    limb(caps, mrs, add(o, 0.0, 1.27, -0.24), add(o, 0.22, 1.2, -0.08), [0.058, 0.048, 0.04], 0.62, 0.04);

    // ---- Lady: fitted bodice, bare arms, flowing gown, faces -x ----
    const lWaist = add(o, 0.16, 0.95, 0), lSh = add(o, 0.155, 1.41, 0);
    caps.push(tube(lWaist, lSh, 0, 0, 0.85, { prof: [[0, 0.1], [0.25, 0.085], [0.65, 0.115], [0.88, 0.125], [1, 0.085]], depth: 0.66 }));
    caps.push(tube(add(o, 0.155, 1.41, 0), add(o, 0.16, 1.5, 0.01), 0.038, 0.034, 1)); // neck
    caps.push(ball(add(o, 0.17, 1.6, 0.05), 0.086, 1, 1.22)); // head turned away, to her left
    caps.push(ball(add(o, 0.24, 1.66, 0.04), 0.058, 0.55)); // chignon
    // Gown: wide skirt with folds, swinging out on the turn and with the bass.
    caps.push(
      tube(lWaist, [0.1, 0.02, 0], 0, 0, 0.92, {
        prof: [[0, 0.1], [0.12, 0.17], [0.45, 0.27], [0.8, 0.38], [1, 0.47 + bass * 0.05]],
        gown: true,
      }),
    );
    const lrs = add(o, 0.15, 1.37, 0.15), lls = add(o, 0.15, 1.37, -0.15);
    limb(caps, lrs, add(o, 0.09, 1.3, 0.33), J, [0.04, 0.032, 0.026], 1, 0.03);
    limb(caps, lls, add(o, 0.03, 1.33, -0.2), add(o, -0.12, 1.42, -0.17), [0.04, 0.032, 0.026], 1, 0.03);
    return caps;
  };

  const radiusAt = (cp: Cap, u: number) => {
    if (!cp.prof) return cp.r0 + (cp.r1 - cp.r0) * Math.min(1, Math.max(0, u));
    const p = cp.prof;
    const v = Math.min(1, Math.max(0, u));
    for (let k = 1; k < p.length; k++) {
      if (v <= p[k][0]) {
        const f = (v - p[k - 1][0]) / (p[k][0] - p[k - 1][0]);
        const e = f * f * (3 - 2 * f);
        return p[k - 1][1] + (p[k][1] - p[k - 1][1]) * e;
      }
    }
    return p[p.length - 1][1];
  };

  // Fixed share of particles per part (by surface area), and fixed random coordinates per particle.
  const first = pose(0, 0);
  const area = first.map((cp) => {
    if (cp.ball) return 4 * cp.r0 * cp.r0 * (cp.elong ?? 1) * 3.2;
    const len = Math.hypot(cp.b[0] - cp.a[0], cp.b[1] - cp.a[1], cp.b[2] - cp.a[2]);
    let r = 0;
    for (let k = 0; k <= 8; k++) r += radiusAt(cp, k / 8) / 9;
    return 2 * Math.PI * r * len * (cp.gown ? 1.15 : 1);
  });
  const total = area.reduce((a, b) => a + b, 0);
  const owner = new Uint16Array(nDancers);
  let i0 = 0;
  first.forEach((_, ci) => {
    const n = ci === first.length - 1 ? nDancers - i0 : Math.round((area[ci] / total) * nDancers);
    for (let k = 0; k < n && i0 < nDancers; k++) owner[i0++] = ci;
  });
  const U = new Float32Array(nDancers), PH = new Float32Array(nDancers), RR = new Float32Array(nDancers);
  for (let i = 0; i < nDancers; i++) {
    U[i] = rnd();
    PH[i] = rnd() * Math.PI * 2;
    // mostly on the surface, a few inside, so forms read solid
    RR[i] = rnd() < 0.85 ? 0.94 + 0.06 * rnd() : Math.sqrt(rnd());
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
  // Key light from the upper left, in front; a rim light outlines the silhouettes.
  const LX = -0.45, LY = 0.65, LZ = 0.6;
  const shade = (base: number, nx: number, ny: number, nz: number) => {
    const d = Math.max(0, nx * LX + ny * LY + nz * LZ);
    const rim = Math.pow(1 - Math.abs(nz), 2.5) * 0.45;
    return Math.min(1, base * (0.18 + 0.82 * d) + rim * (0.4 + base * 0.6));
  };

  /** Write every particle's target for time t (seconds) into out (RGBA float texture data). */
  const update = (t: number, bass: number, out: Float32Array) => {
    let j = 0;
    for (let i = 0; i < nPiano; i++, j++) put(out, j, piano[i * 4], piano[i * 4 + 1], piano[i * 4 + 2], piano[i * 4 + 3]);
    const caps = pose(t, bass);
    const basis = caps.map((cp) => {
      let dx = cp.b[0] - cp.a[0], dy = cp.b[1] - cp.a[1], dz = cp.b[2] - cp.a[2];
      const l = Math.hypot(dx, dy, dz) || 1;
      dx /= l; dy /= l; dz /= l;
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
    const spin = 0.1 + bass * 0.08;
    for (let i = 0; i < nDancers; i++, j++) {
      const cp = caps[owner[i]];
      const u = U[i];
      const ph = PH[i];
      let x: number, y: number, z: number, nx: number, ny: number, nz: number;
      if (cp.ball) {
        const cz = u * 2 - 1;
        const sz = Math.sqrt(1 - cz * cz);
        nx = Math.cos(ph) * sz; nz = Math.sin(ph) * sz; ny = cz;
        const r = cp.r0 * RR[i];
        x = cp.a[0] + nx * r;
        y = cp.a[1] + ny * r * (cp.elong ?? 1);
        z = cp.a[2] + nz * r;
      } else {
        let r = radiusAt(cp, u) * RR[i];
        if (cp.gown) {
          // folds that deepen toward the hem, and a hem that swings with the turn
          r *= 1 + u * u * (0.07 * Math.sin(ph * 9 + u * 3) + 0.1 * Math.sin(ph * 2 + t * 2.2) + spin);
        }
        const B = basis[owner[i]];
        const dep = cp.depth ?? 1;
        const cph = Math.cos(ph), sph = Math.sin(ph);
        const ax = cp.a[0] + (cp.b[0] - cp.a[0]) * u;
        const ay = cp.a[1] + (cp.b[1] - cp.a[1]) * u;
        const az = cp.a[2] + (cp.b[2] - cp.a[2]) * u;
        nx = B[0] * cph + B[3] * sph * dep;
        ny = B[1] * cph + B[4] * sph * dep;
        nz = B[2] * cph + B[5] * sph * dep;
        x = ax + nx * r;
        y = ay + ny * r;
        z = az + nz * r;
        if (cp.gown) x -= u * u * 0.08; // the train trails behind the turn
        const nl = Math.hypot(nx, ny, nz) || 1;
        nx /= nl; ny /= nl; nz /= nl;
      }
      x *= SC; y *= SC; z *= SC; // dancers drawn larger than life against the piano
      const rx = x * ct - z * st;
      z = x * st + z * ct;
      x = rx;
      const rnx = nx * ct - nz * st;
      nz = nx * st + nz * ct;
      nx = rnx;
      put(out, j, x + cx, y + TOP, z + cz0, shade(cp.lum, nx, ny, nz));
    }
    for (let i = 0; i < nDust; i++, j++) put(out, j, dust[i * 4], dust[i * 4 + 1], dust[i * 4 + 2], dust[i * 4 + 3]);
  };
  return { update };
}
