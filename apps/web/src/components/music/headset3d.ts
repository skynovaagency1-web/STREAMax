import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { MarchingCubes } from "three/examples/jsm/objects/MarchingCubes.js";

/**
 * "Liquid" Now-playing scene (three.js), for non-classical music.
 * A large, physically shaded headset hangs around a ferrofluid speaker: black liquid in a glass
 * window that climbs, splashes and spikes with the music (after the user's ferrofluid-speaker video)
 * (after the user's gradient-blob poster). Shapes only, Davimax sand palette, no text.
 * Timeline: slide in (0-700 ms), full 360° turn (700 ms-introMs), then float; the ferrofluid dances with bass, mids and highs.
 */
export function mountHeadset(
  canvas: HTMLCanvasElement,
  /** Live audio levels 0..1: bass, mids, highs. */
  getLevels: () => [number, number, number],
  opts: { introMs: number; reduce: boolean; startAt?: number; afterRender?: (now: number) => void },
) {
  const small = Math.min(innerWidth, innerHeight) < 700;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xe3d3c1);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environment = env;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0.15, 10);

  scene.add(new THREE.HemisphereLight(0xfff4e6, 0x534133, 0.7));
  const key = new THREE.DirectionalLight(0xfff1e0, 2.4);
  key.position.set(-4, 6, 6);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xe3d3c1, 1.8);
  rim.position.set(6, 1, -5);
  scene.add(rim);

  // Backdrop the glass can refract: light sand with soft darker shapes.
  const backdropMat = new THREE.MeshBasicMaterial({ map: backdropTexture(), toneMapped: false });
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), backdropMat);
  backdrop.position.z = -6;
  scene.add(backdrop);

  // ---------- Headset ----------
  const tex = textures();
  const { headset, metal } = buildHeadset(tex);
  headset.position.y = 1.0;
  const pivot = new THREE.Group();
  pivot.add(headset);
  scene.add(pivot);

  // Soft contact shadow
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(6, 1.6),
    new THREE.MeshBasicMaterial({ map: tex.shadow, transparent: true, depthWrite: false, toneMapped: false }),
  );
  shadow.position.set(0, -3.55, 0);
  scene.add(shadow);

  // ---------- Ferrofluid speaker (after the user's ferrofluid-speaker video) ----------
  // A glazed ceramic sphere on three legs with a tilted glass window. Inside, black ferrofluid
  // pools at the bottom, climbs toward the magnet with the bass, throws droplets on the mids and
  // grows spikes on the highs. The headset hangs around it.
  const R = 1.85;
  const speaker = new THREE.Group();
  speaker.position.y = -0.75;
  scene.add(speaker);
  const ceramic = new THREE.MeshPhysicalMaterial({ color: 0xf2e6d8, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12, sheen: 0.3, sheenColor: new THREE.Color(0xffffff) });
  const inner = new THREE.MeshPhysicalMaterial({ color: 0xe3d3c1, roughness: 0.18, metalness: 0.35, side: THREE.BackSide });
  const tilt = Math.PI / 2 - 0.42; // window faces the viewer, tipped up
  const OPEN = 1.02;
  const shellGeo = new THREE.SphereGeometry(R, 96, 64, 0, Math.PI * 2, OPEN, Math.PI - OPEN);
  shellGeo.rotateX(tilt);
  speaker.add(new THREE.Mesh(shellGeo, ceramic));
  const innerGeo = new THREE.SphereGeometry(R * 0.985, 96, 64, 0, Math.PI * 2, OPEN, Math.PI - OPEN);
  innerGeo.rotateX(tilt);
  speaker.add(new THREE.Mesh(innerGeo, inner));
  // Polished rim where the glass meets the ceramic.
  const rimRing = new THREE.Mesh(new THREE.TorusGeometry(R * Math.sin(OPEN), 0.045, 20, 160), metal);
  rimRing.position.set(0, 0, R * Math.cos(OPEN));
  const rimHolder = new THREE.Group();
  rimHolder.add(rimRing);
  rimHolder.rotation.x = tilt - Math.PI / 2;
  speaker.add(rimHolder);
  // Glass dome
  const glassGeo = new THREE.SphereGeometry(R * 1.004, 96, 48, 0, Math.PI * 2, 0, OPEN);
  glassGeo.rotateX(tilt);
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, transmission: 1, thickness: 0.25, roughness: 0.02, ior: 1.5,
    clearcoat: 1, clearcoatRoughness: 0.02, iridescence: 0.25, iridescenceIOR: 1.3, envMapIntensity: 1.5,
    transparent: true,
  });
  speaker.add(new THREE.Mesh(glassGeo, glass));
  // Legs
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
    const leg = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.35, 32), ceramic);
    leg.rotation.x = Math.PI;
    leg.position.set(Math.cos(a) * R * 0.55, -R * 0.98, Math.sin(a) * R * 0.55);
    leg.rotation.z = Math.cos(a) * 0.35;
    leg.rotation.x = Math.PI - Math.sin(a) * 0.35;
    speaker.add(leg);
  }
  // Ferrofluid (marching cubes metaballs inside the sphere)
  const ink = new THREE.MeshPhysicalMaterial({ color: 0x050403, roughness: 0.07, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.8 });
  const res = small ? 30 : 42;
  const fluid = new MarchingCubes(res, ink, false, false, small ? 30000 : 60000);
  fluid.scale.setScalar(R * 0.9);
  speaker.add(fluid);
  const rad = (r: number) => 92 * r * r; // strength for a ball of radius r (cube units, 0..1)
  type Drop = { x: number; y: number; z: number; vx: number; vy: number; vz: number; r: number; free: boolean };
  const drops: Drop[] = Array.from({ length: 7 }, (_, i) => ({ x: 0.5, y: 0.2, z: 0.5, vx: 0, vy: 0, vz: 0, r: 0.035 + (i % 3) * 0.015, free: false }));
  let rise = 0;
  let spikeLv = 0;
  let prevB = 0;
  const fit = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    // Speaker + headset ~7.4 units tall, ~6.6 wide: keep it in the upper part, clear of the caption.
    camera.position.z = Math.max(11.6 / (2 * tan), 7.4 / (2 * tan * (w / h)));
    camera.position.y = w / h < 0.8 ? -1.7 : -1.5;
    camera.updateProjectionMatrix();
    const dist = camera.position.z - backdrop.position.z;
    const vh = 2 * tan * dist;
    backdrop.scale.set(vh * camera.aspect * 1.1, vh * 1.1, 1);
    backdrop.position.y = camera.position.y;
  };
  fit();
  const ro = new ResizeObserver(fit);
  ro.observe(canvas);

  const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const out = (x: number) => 1 - Math.pow(1 - x, 3);
  const start = opts.startAt ?? performance.now();
  const rest = -0.45;
  let raf = 0;
  const tick = (now: number) => {
    const t = now - start;
    const s = t / 1000;
    const [bass, mid, high] = getLevels();
    if (opts.reduce) {
      pivot.rotation.y = rest;
    } else if (t < 700) {
      const k = out(t / 700);
      pivot.position.x = (1 - k) * 8;
      pivot.rotation.z = (1 - k) * -0.35;
      pivot.rotation.y = rest;
    } else if (t < opts.introMs) {
      pivot.position.x = 0;
      pivot.rotation.z = 0;
      pivot.rotation.y = rest + ease((t - 700) / (opts.introMs - 700)) * Math.PI * 2;
    } else {
      const f = (t - opts.introMs) / 1000;
      // Ease back to centre even if a slow first frame skipped the intro.
      pivot.position.x *= 0.9;
      pivot.rotation.z *= 0.9;
      pivot.rotation.y = rest + Math.sin(f * 0.5) * 0.28;
      pivot.position.y = Math.sin(f * 1.4) * 0.12;
      pivot.rotation.x = Math.sin(f * 0.9) * 0.04;
    }
    pivot.scale.setScalar(1.25 * (1 + bass * 0.035));
    key.intensity = 2.2 + bass * 1.2;
    shadow.scale.setScalar(1 - pivot.position.y * 0.3);

    // Ferrofluid: pool + bass column + droplets + high-frequency spikes.
    const live = !opts.reduce && t > opts.introMs * 0.6;
    rise += ((live ? Math.min(1, bass * 1.15) : 0.08) - rise) * (bass > rise ? 0.35 : 0.06);
    spikeLv += ((live ? high : 0) - spikeLv) * 0.3;
    fluid.reset();
    const sw = Math.sin(s * 0.7) * 0.03;
    // Pool on the floor of the sphere (cube y ~0.2)
    // A wide, flat, slowly breathing puddle: two rings of balls at the same height.
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + s * 0.18;
      const spread = (i % 2 ? 0.17 : 0.1) * (1 - rise * 0.35) * (1 + 0.15 * Math.sin(s * 1.1 + i * 1.7));
      fluid.addBall(0.5 + Math.cos(a) * spread + sw, 0.17, 0.52 + Math.sin(a) * spread * 0.8, rad(0.075 - rise * 0.012), 12);
    }
    // Column climbing toward the magnet (centre of the sphere), mushroom cap on top.
    const top = 0.22 + rise * 0.34;
    const n = 5;
    for (let i = 1; i <= n; i++) {
      const k = i / n;
      const wob = (Math.sin(s * 2.3 + k * 5) * 0.025 + Math.sin(s * 5.1 - k * 3) * 0.01) * (0.5 + mid);
      fluid.addBall(0.5 + wob + sw * (1 - k), 0.2 + (top - 0.2) * k, 0.52 + wob * 0.6, rad(0.05 + rise * 0.02 - k * 0.012), 12);
    }
    const cap = 0.06 + rise * 0.07;
    // Irregular cap: a main lobe and two smaller ones that orbit it.
    fluid.addBall(0.5 + sw * 0.3, top + 0.02, 0.52, rad(cap), 12);
    for (let i = 0; i < 2; i++) {
      const a = s * (0.9 + i * 0.4) + i * 2.6;
      fluid.addBall(0.5 + Math.cos(a) * cap * 0.8, top + 0.01 - i * 0.02, 0.52 + Math.sin(a) * cap * 0.6, rad(cap * 0.62), 12);
    }
    // Spikes around the cap (the needles real ferrofluid grows in a strong field).
    if (spikeLv > 0.08) {
      const m = 10;
      for (let i = 0; i < m; i++) {
        const a = (i / m) * Math.PI * 2 + s * 0.6;
        const el = 0.35 + 0.5 * Math.sin(i * 2.3);
        const d = cap + 0.02 + spikeLv * 0.05 * (0.6 + 0.4 * Math.sin(s * 9 + i));
        fluid.addBall(0.5 + Math.cos(a) * Math.cos(el) * d, top + 0.02 + Math.sin(el) * d, 0.52 + Math.sin(a) * Math.cos(el) * d, rad(0.022 + spikeLv * 0.012), 12);
      }
    }
    // Droplets: thrown off the cap on a bass hit, fall back and merge into the pool.
    const hit = live && bass > 0.65 && bass - prevB > 0.07;
    prevB = bass;
    for (const d of drops) {
      if (!d.free) {
        d.x = 0.5;
        d.y = top;
        d.z = 0.52;
        if (hit && Math.random() < 0.5) {
          d.free = true;
          const a = Math.random() * Math.PI * 2;
          const sp = 0.25 + Math.random() * 0.35 + mid * 0.2;
          d.vx = Math.cos(a) * sp;
          d.vz = Math.sin(a) * sp * 0.6;
          d.vy = 0.3 + Math.random() * 0.5;
        }
        continue;
      }
      const dt = 1 / 60;
      d.vy -= 1.6 * dt;
      // Magnet pulls droplets back toward the column.
      d.vx += (0.5 - d.x) * 2.2 * dt;
      d.vz += (0.52 - d.z) * 2.2 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.z += d.vz * dt;
      // Stay inside the sphere.
      const dx = d.x - 0.5, dy = d.y - 0.5, dz = d.z - 0.5;
      const L = Math.hypot(dx, dy, dz);
      if (L > 0.4) {
        d.x = 0.5 + (dx / L) * 0.4;
        d.y = 0.5 + (dy / L) * 0.4;
        d.z = 0.5 + (dz / L) * 0.4;
        d.vx *= -0.3;
        d.vy *= -0.3;
        d.vz *= -0.3;
      }
      if (d.y < 0.22 && d.vy < 0) d.free = false;
      fluid.addBall(d.x, d.y, d.z, rad(d.r), 12);
    }
    fluid.update();

    renderer.render(scene, camera);
    opts.afterRender?.(now);
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
    scene.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose();
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach((mm: THREE.Material) => mm.dispose());
      }
    });
    Object.values(tex).forEach((t) => t.dispose());
    backdropMat.map?.dispose();
    env.dispose();
    pmrem.dispose();
    renderer.dispose();
  };
}

function canvasTex(size: number, draw: (g: CanvasRenderingContext2D, s: number) => void, srgb = true) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  draw(c.getContext("2d")!, size);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function backdropTexture() {
  return canvasTex(1024, (g, s) => {
    const bg = g.createLinearGradient(0, 0, 0, s);
    bg.addColorStop(0, "#f2e6d8");
    bg.addColorStop(1, "#d9c8b4");
    g.fillStyle = bg;
    g.fillRect(0, 0, s, s);
    // Soft frosted colour fields
    g.filter = "blur(60px)";
    const fields: [number, number, number, string][] = [
      [0.2, 0.3, 0.28, "#cdb69e"],
      [0.8, 0.25, 0.25, "#bab0a7"],
      [0.75, 0.8, 0.3, "#c9a98a"],
      [0.25, 0.8, 0.22, "#e8d9c6"],
    ];
    for (const [x, y, r, c] of fields) {
      g.fillStyle = c;
      g.beginPath();
      g.arc(x * s, y * s, r * s, 0, Math.PI * 2);
      g.fill();
    }
    // Darker pebbles for the glass to bend (contrast, no text)
    // Prism light: soft diagonal caustic bands, like light through the glass drops (kept faint, sand-warm).
    g.filter = "blur(14px)";
    g.globalCompositeOperation = "screen";
    const bands: [number, number][] = [[0.15, 0.78], [0.55, 0.92], [0.7, 0.28]];
    for (const [bx, by] of bands) {
      const lg = g.createLinearGradient(bx * s - 0.12 * s, by * s, bx * s + 0.12 * s, by * s - 0.06 * s);
      ["rgba(255,190,170,0)", "rgba(255,200,180,0.35)", "rgba(255,240,190,0.35)", "rgba(190,225,230,0.3)", "rgba(210,190,240,0.25)", "rgba(210,190,240,0)"].forEach((c, i) => lg.addColorStop(i / 5, c));
      g.fillStyle = lg;
      g.save();
      g.translate(bx * s, by * s);
      g.rotate(-0.35);
      g.fillRect(-0.12 * s, -0.5 * s, 0.24 * s, s);
      g.restore();
    }
    g.globalCompositeOperation = "source-over";
    g.filter = "blur(16px)";
    g.globalAlpha = 0.28;
    g.fillStyle = "#6c5d50";
    const pebbles: [number, number, number, number, number][] = [
      [0.14, 0.62, 0.09, 0.05, 0.4],
      [0.86, 0.6, 0.07, 0.11, -0.3],
      [0.58, 0.12, 0.06, 0.035, 0.2],
      [0.36, 0.9, 0.08, 0.04, -0.2],
    ];
    for (const [x, y, rx, ry, a] of pebbles) {
      g.beginPath();
      g.ellipse(x * s, y * s, rx * s, ry * s, a, 0, Math.PI * 2);
      g.fill();
    }
    g.filter = "none";
    g.globalAlpha = 1;
  });
}

export type CupParts = {
  group: THREE.Group; side: number;
  cup: THREE.Mesh; capRing: THREE.Mesh; capDisc: THREE.Mesh; cush: THREE.Mesh; grill: THREE.Mesh; fork: THREE.Mesh;
};

/** The Davimax headset model (band, pad, cups, sliders, charm and bear), shared by the stage and the scroll story. */
export function buildHeadset(tex: ReturnType<typeof textures>) {
  const cups: CupParts[] = [];
  const metal = new THREE.MeshPhysicalMaterial({ color: 0xe8dccd, metalness: 1, roughness: 0.22, clearcoat: 0.6, clearcoatRoughness: 0.2 });
  const shell = new THREE.MeshPhysicalMaterial({ color: 0xcdb69e, metalness: 0.15, roughness: 0.42, clearcoat: 0.8, clearcoatRoughness: 0.25 });
  const knit = new THREE.MeshStandardMaterial({ color: 0xd9c8b4, roughness: 0.95, map: tex.knit, bumpMap: tex.knit, bumpScale: 0.6 });
  const leather = new THREE.MeshPhysicalMaterial({
    color: 0x8a7765, roughness: 0.6, normalMap: tex.leather, normalScale: new THREE.Vector2(0.35, 0.35),
    sheen: 0.4, sheenColor: new THREE.Color(0xe3d3c1),
  });
  const cushion = new THREE.MeshPhysicalMaterial({
    color: 0xe3d3c1, roughness: 0.68, normalMap: tex.leather, normalScale: new THREE.Vector2(0.25, 0.25),
    sheen: 1, sheenColor: new THREE.Color(0xfff4e6), sheenRoughness: 0.5,
  });
  const fabric = new THREE.MeshStandardMaterial({ color: 0x3c2a21, roughness: 0.95, map: tex.mesh });
  const plush = new THREE.MeshStandardMaterial({ color: 0x534133, roughness: 1, bumpMap: tex.knit, bumpScale: 0.4 });
  const muzzle = new THREE.MeshStandardMaterial({ color: 0x9a8875, roughness: 1 });

  const headset = new THREE.Group();
  const arc = (r: number) =>
    new THREE.CatmullRomCurve3(Array.from({ length: 33 }, (_, i) => new THREE.Vector3(Math.cos((i / 32) * Math.PI) * r, Math.sin((i / 32) * Math.PI) * r, 0)));
  const band = new THREE.Mesh(new THREE.TubeGeometry(arc(1.78), 160, 0.17, 32), knit);
  band.scale.z = 1.6;
  headset.add(band);
  const pad = new THREE.Mesh(new THREE.TubeGeometry(arc(1.58), 160, 0.11, 24), leather);
  pad.scale.z = 1.7;
  headset.add(pad);

  // Rounded cup shell from a lathe profile.
  const profile = [
    [0.0, 0.3], [0.45, 0.29], [0.7, 0.24], [0.84, 0.14], [0.9, 0.02], [0.9, -0.14], [0.86, -0.2],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const cupGeo = new THREE.LatheGeometry(profile, 96);
  for (const side of [-1, 1]) {
    const g = new THREE.Group();
    g.position.set(side * 1.98, -1.55, 0);
    const cup = new THREE.Mesh(cupGeo, shell);
    cup.rotation.z = side > 0 ? -Math.PI / 2 : Math.PI / 2;
    g.add(cup);
    const capRing = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.035, 16, 96), metal);
    capRing.rotation.y = Math.PI / 2;
    capRing.position.x = side * 0.27;
    g.add(capRing);
    const capDisc = new THREE.Mesh(new THREE.CircleGeometry(0.6, 64), metal);
    capDisc.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    capDisc.position.x = side * 0.3;
    g.add(capDisc);
    const cush = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.27, 48, 96), cushion);
    cush.rotation.y = Math.PI / 2;
    cush.scale.z = 0.8;
    cush.position.x = side * -0.33;
    g.add(cush);
    const grill = new THREE.Mesh(new THREE.CircleGeometry(0.5, 64), fabric);
    grill.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
    grill.position.x = side * -0.24;
    g.add(grill);
    const fork = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.055, 16, 64, Math.PI), metal);
    fork.rotation.y = Math.PI / 2;
    g.add(fork);
    headset.add(g);
    cups.push({ group: g, side, cup, capRing, capDisc, cush, grill, fork });
    const slider = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.5, 8, 24), metal);
    slider.position.set(side * 1.79, -0.3, 0);
    headset.add(slider);
  }

  // Charm and bear (as in the user's reference)
  for (let i = 0; i < 6; i++) {
    const link = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.016, 10, 20), metal);
    link.position.set(-2.0, -0.2 - i * 0.1, 0.33);
    link.rotation.y = i % 2 ? Math.PI / 2 : 0;
    headset.add(link);
  }
  const tag = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 48), [
    metal,
    new THREE.MeshStandardMaterial({ map: tex.tag, roughness: 0.4 }),
    metal,
  ]);
  tag.rotation.x = Math.PI / 2;
  tag.position.set(-2.0, -0.92, 0.36);
  headset.add(tag);
  const bear = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 32, 24), plush);
  body.scale.set(1, 1.1, 0.9);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 32, 24), plush);
  head.position.y = 0.33;
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 12), muzzle);
  snout.position.set(0, 0.3, 0.17);
  bear.add(body, head, snout);
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), plush);
    ear.position.set(s * 0.15, 0.5, 0);
    bear.add(ear);
  }
  bear.position.set(0.95, 1.66, 0.05);
  bear.rotation.z = -0.4;
  headset.add(bear);

  return { headset, cups, metal, bear };
}

export function textures() {
  const knit = canvasTex(128, (g, s) => {
    g.fillStyle = "#d9c8b4";
    g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 4)
      for (let x = 0; x < s; x += 4) {
        g.fillStyle = (x + y) % 8 ? "rgba(255,248,238,0.55)" : "rgba(83,65,51,0.25)";
        g.fillRect(x, y, 3, 2);
      }
  });
  knit.wrapS = knit.wrapT = THREE.RepeatWrapping;
  knit.repeat.set(40, 3);
  const leather = canvasTex(
    256,
    (g, s) => {
      g.fillStyle = "rgb(128,128,255)";
      g.fillRect(0, 0, s, s);
      for (let i = 0; i < 2600; i++) {
        const x = Math.random() * s;
        const y = Math.random() * s;
        const r = 1 + Math.random() * 3;
        g.fillStyle = `rgba(${100 + Math.random() * 56},${100 + Math.random() * 56},255,0.5)`;
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.fill();
      }
    },
    false,
  );
  leather.wrapS = leather.wrapT = THREE.RepeatWrapping;
  leather.repeat.set(6, 6);
  const mesh = canvasTex(128, (g, s) => {
    g.fillStyle = "#2a201a";
    g.fillRect(0, 0, s, s);
    g.fillStyle = "#4a3a2f";
    for (let y = 0; y < s; y += 6) for (let x = (y / 6) % 2 ? 3 : 0; x < s; x += 6) g.fillRect(x, y, 2, 2);
  });
  mesh.wrapS = mesh.wrapT = THREE.RepeatWrapping;
  mesh.repeat.set(4, 4);
  const tag = canvasTex(128, (g, s) => {
    g.fillStyle = "#221b17";
    g.fillRect(0, 0, s, s);
    g.fillStyle = "#f2e6d8";
    g.font = "600 84px Georgia, serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("D", s / 2, s / 2 + 6);
  });
  const shadow = canvasTex(256, (g, s) => {
    const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    r.addColorStop(0, "rgba(60,42,33,0.45)");
    r.addColorStop(1, "rgba(60,42,33,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, s, s);
  });
  return { knit, leather, mesh, tag, shadow };
}
