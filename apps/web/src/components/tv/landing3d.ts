import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/*
 * Davimaxx TV landing scene: a quiet, surreal seascape in the Davimaxx sand palette.
 * Misty sea, weathered rocks, floating pebbles and a dark sphere, drifting clouds,
 * a vintage projector resting on the left rocks and a long film-strip ribbon curling
 * up from the right rock, printed with stills from the catalogue.
 */

const SKY = 0xe3d3c1;

/** Rounded block: a bevelled extrusion of a rounded rectangle, centred on the origin. */
function block(w: number, h: number, d: number, r: number) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 0.08, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 4, curveSegments: 12 });
  g.translate(0, 0, -(d - 0.08) / 2);
  return g;
}


/** Vintage projector (reels, lamp house, glowing lens). Returns the group and its animated parts. */
function buildProjector() {
  const body = new THREE.MeshPhysicalMaterial({ color: 0x3a2d25, metalness: 0.55, roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.3 });
  const trim = new THREE.MeshPhysicalMaterial({ color: 0xcdb69e, metalness: 1, roughness: 0.25 });
  const steel = new THREE.MeshPhysicalMaterial({ color: 0xd9cbbb, metalness: 1, roughness: 0.2 });
  const black = new THREE.MeshStandardMaterial({ color: 0x120d0b, roughness: 0.5, metalness: 0.3 });
  const film = new THREE.MeshStandardMaterial({ color: 0x1c1512, roughness: 0.35, metalness: 0.1 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xfff1dc, emissive: 0xfff0d8, emissiveIntensity: 2.4, roughness: 0.05, metalness: 0 });

  const proj = new THREE.Group();

  // Lamp house + mechanism.
  const house = new THREE.Mesh(block(2.0, 1.15, 1.0, 0.16), body);
  house.position.set(0.15, 0, 0);
  proj.add(house);
  const plate = new THREE.Mesh(block(1.5, 0.75, 0.04, 0.1), trim);
  plate.position.set(0.15, 0.02, 0.52);
  proj.add(plate);
  for (let i = 0; i < 6; i++) {
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.02), black);
    vent.position.set(0.55 + i * 0.1, 0.02, 0.55);
    proj.add(vent);
  }
  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 40), steel);
  dial.rotation.x = Math.PI / 2;
  dial.position.set(-0.25, 0.05, 0.56);
  proj.add(dial);
  const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.35, 32), body);
  chimney.position.set(0.85, 0.72, 0);
  proj.add(chimney);
  const chimneyCap = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.05, 32), trim);
  chimneyCap.position.set(0.85, 0.92, 0);
  proj.add(chimneyCap);

  // Lens barrel pointing left (towards the screen).
  const barrel = new THREE.Group();
  barrel.position.set(-0.85, -0.05, 0.05);
  proj.add(barrel);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.7, 48), black);
  tube.rotation.z = Math.PI / 2;
  tube.position.x = -0.35;
  barrel.add(tube);
  for (const [x, r] of [[-0.05, 0.27], [-0.45, 0.23], [-0.7, 0.235]] as const) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.025, 12, 48), trim);
    ring.rotation.y = Math.PI / 2;
    ring.position.x = x;
    barrel.add(ring);
  }
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.19, 48), glass);
  lens.rotation.y = -Math.PI / 2;
  lens.position.x = -0.71;
  barrel.add(lens);
  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: (() => {
        const c = document.createElement("canvas");
        c.width = c.height = 128;
        const g = c.getContext("2d")!;
        const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
        r.addColorStop(0, "rgba(255,246,230,1)");
        r.addColorStop(0.25, "rgba(255,236,210,0.55)");
        r.addColorStop(1, "rgba(255,230,200,0)");
        g.fillStyle = r;
        g.fillRect(0, 0, 128, 128);
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        return t;
      })(),
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
    }),
  );
  glow.scale.setScalar(1.3);
  glow.position.x = -0.78;
  barrel.add(glow);

  // Two spoked reels on arms, with the film running down into the gate.
  const reels: THREE.Group[] = [];
  const reel = (x: number, y: number, r: number) => {
    const g = new THREE.Group();
    g.position.set(x, y, 0);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.035, 12, 72), steel);
    g.add(rim);
    const filmPack = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.72, r * 0.72, 0.1, 64), film);
    filmPack.rotation.x = Math.PI / 2;
    g.add(filmPack);
    for (let k = 0; k < 5; k++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.05, r * 0.95, 0.03), steel);
      spoke.position.z = 0.07;
      spoke.rotation.z = (k / 5) * Math.PI * 2;
      spoke.translateY(r * 0.47);
      g.add(spoke);
      const hole = new THREE.Mesh(new THREE.CircleGeometry(r * 0.17, 24), black);
      const a = (k / 5) * Math.PI * 2 + Math.PI / 5;
      hole.position.set(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45, 0.056);
      g.add(hole);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.2, 24), trim);
    hub.rotation.x = Math.PI / 2;
    g.add(hub);
    proj.add(g);
    reels.push(g);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, y - 0.5, 0.06), body);
    arm.position.set(x, (y + 0.5) / 2, -0.12);
    proj.add(arm);
    return g;
  };
  reel(-0.55, 1.45, 0.62);
  reel(0.75, 1.55, 0.62);
  const filmPath = (pts: [number, number, number][]) =>
    new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 48, 0.018, 6), film);
  proj.add(filmPath([[-1.0, 1.1, 0.02], [-1.15, 0.6, 0.1], [-0.6, 0.45, 0.45], [-0.4, 0.1, 0.52]]));
  proj.add(filmPath([[0.3, 1.2, 0.02], [0.0, 0.7, 0.3], [-0.2, 0.3, 0.52]]));

  // Small stand.
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.5, 24), steel);
  neck.position.set(0.15, -0.82, 0);
  proj.add(neck);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.08, 48), body);
  foot.position.set(0.15, -1.08, 0);
  proj.add(foot);

  return { proj, reels, glass, glow };
}

/* ---------- noise ---------- */
function hash(x: number, y: number, z: number) {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
}
function noise(x: number, y: number, z: number) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const fx = x - ix, fy = y - iy, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  const c = (dx: number, dy: number, dz: number) => hash(ix + dx, iy + dy, iz + dz);
  return l(
    l(l(c(0, 0, 0), c(1, 0, 0), u), l(c(0, 1, 0), c(1, 1, 0), u), v),
    l(l(c(0, 0, 1), c(1, 0, 1), u), l(c(0, 1, 1), c(1, 1, 1), u), v),
    w,
  );
}
function fbm(x: number, y: number, z: number) {
  let a = 0.5, f = 1, s = 0;
  for (let i = 0; i < 4; i++) {
    s += a * noise(x * f, y * f, z * f);
    f *= 2.1;
    a *= 0.5;
  }
  return s;
}

/** A weathered rock: a displaced icosphere, squashed, with a flattened base. */
function rock(seed: number, sx: number, sy: number, sz: number, detail = 5, amp = 0.45) {
  const g = mergeVertices(new THREE.IcosahedronGeometry(1, detail)); // shared vertices = smooth shading
  const p = g.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = fbm(v.x * 2.2 + seed, v.y * 2.2 + seed * 0.7, v.z * 2.2 - seed);
    // strata: horizontal ledges like eroded sandstone
    const ledge = Math.sin(v.y * 11 + n * 5) * 0.06;
    v.multiplyScalar(1 + (n - 0.5) * amp * 2 + ledge);
    v.set(v.x * sx, v.y * sy, v.z * sz);
    if (v.y < -sy * 0.55) v.y = -sy * 0.55 + (v.y + sy * 0.55) * 0.15;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

function radialTexture(stops: [number, string][], size = 256) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [o, col] of stops) r.addColorStop(o, col);
  g.fillStyle = r;
  g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** A soft cloud made of overlapping puffs, drawn once on a canvas. */
function cloudTexture(seed: number) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const g = c.getContext("2d")!;
  for (let i = 0; i < 22; i++) {
    const x = 90 + hash(i, seed, 1) * 330;
    const y = 120 + (hash(i, seed, 2) - 0.5) * 70 - Math.sin(((x - 90) / 330) * Math.PI) * 30;
    const r = 40 + hash(i, seed, 3) * 70;
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, "rgba(250,243,234,0.55)");
    grad.addColorStop(1, "rgba(250,243,234,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 256);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** A twisting ribbon along a curve. u runs along the length, v across. */
function ribbon(curve: THREE.Curve<THREE.Vector3>, width: (t: number) => number, twist: (t: number) => number, n = 360) {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const frames = curve.computeFrenetFrames(n, false);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const p = curve.getPointAt(t);
    const a = twist(t);
    const side = frames.normals[i].clone().multiplyScalar(Math.cos(a)).add(frames.binormals[i].clone().multiplyScalar(Math.sin(a)));
    const w = width(t) / 2;
    pos.push(p.x - side.x * w, p.y - side.y * w, p.z - side.z * w, p.x + side.x * w, p.y + side.y * w, p.z + side.z * w);
    uv.push(t, 0, t, 1);
    if (i < n) {
      const k = i * 2;
      idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Film strip texture: dark base, sprocket holes, frames that fill in with stills once loaded. */
function filmTexture(stills: string[], frames: number) {
  const fw = 220, fh = 160, W = fw * frames, H = 256;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const tones = ["#8a7765", "#9a8875", "#6c5d50", "#bab0a7"];
  const draw = (imgs: (HTMLImageElement | null)[]) => {
    g.fillStyle = "#221b17";
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < frames; i++) {
      const x = i * fw + 10, y = (H - fh) / 2;
      const im = imgs.length ? imgs[i % imgs.length] : null;
      if (im && im.naturalWidth) {
        const s = Math.max((fw - 20) / im.naturalWidth, fh / im.naturalHeight);
        const sw = (fw - 20) / s, sh = fh / s;
        g.save();
        g.filter = "sepia(0.55) saturate(0.8) contrast(1.05)";
        g.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) / 2, sw, sh, x, y, fw - 20, fh);
        g.restore();
      } else {
        const gr = g.createLinearGradient(x, y, x + fw, y + fh);
        gr.addColorStop(0, tones[i % 4]);
        gr.addColorStop(1, tones[(i + 1) % 4]);
        g.fillStyle = gr;
        g.fillRect(x, y, fw - 20, fh);
      }
      // sprocket holes
      g.fillStyle = "#e3d3c1";
      for (let k = 0; k < 5; k++) {
        const hx = i * fw + 14 + k * 42;
        for (const hy of [14, H - 30]) {
          g.beginPath();
          g.roundRect(hx, hy, 22, 16, 4);
          g.fill();
        }
      }
    }
    tex.needsUpdate = true;
  };
  draw([]);
  if (stills.length) {
    let left = stills.length;
    const imgs: (HTMLImageElement | null)[] = stills.map(() => null);
    stills.forEach((src, i) => {
      const im = new Image();
      im.crossOrigin = "anonymous";
      im.onload = () => {
        imgs[i] = im;
        if (--left === 0) draw(imgs.filter(Boolean));
      };
      im.onerror = () => {
        if (--left === 0) draw(imgs.filter(Boolean));
      };
      im.src = src;
    });
  }
  return tex;
}

type Mounted = { dispose(): void };

/** Shared renderer boilerplate: sizing, visibility pausing, pointer parallax, frame loop. */
function stage(canvas: HTMLCanvasElement, reduce: boolean, onFrame: (t: number, px: number, py: number) => void, onResize: (w: number, h: number) => void) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x000000, 0);
  const fit = () => {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    onResize(w, h);
  };
  fit();
  const ro = new ResizeObserver(fit);
  ro.observe(canvas);
  let visible = true;
  const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
  io.observe(canvas);
  let tx = 0, ty = 0, px = 0, py = 0;
  const move = (e: PointerEvent) => {
    tx = (e.clientX / innerWidth) * 2 - 1;
    ty = (e.clientY / innerHeight) * 2 - 1;
  };
  addEventListener("pointermove", move, { passive: true });
  let raf = 0;
  const t0 = performance.now();
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    if (!visible) return;
    px += (tx - px) * 0.04;
    py += (ty - py) * 0.04;
    onFrame(reduce ? 0 : (now - t0) / 1000, reduce ? 0 : px, reduce ? 0 : py);
  };
  raf = requestAnimationFrame(loop);
  return {
    renderer,
    dispose(scene: THREE.Scene) {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      removeEventListener("pointermove", move);
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh || o instanceof THREE.Sprite) {
          o.geometry.dispose();
          const ms = Array.isArray(o.material) ? o.material : [o.material];
          ms.forEach((m: THREE.Material & { map?: THREE.Texture | null }) => {
            m.map?.dispose();
            m.dispose();
          });
        }
      });
      renderer.dispose();
    },
  };
}

/** The hero seascape. */
export function mountLanding(canvas: HTMLCanvasElement, opts: { reduce: boolean; stills: string[] }): Mounted {
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(SKY, 14, 60);
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 200);
  const look = new THREE.Vector3(0, 1.2, 0);
  let baseZ = 15;
  let baseX = 0;
  let lookY = 1.4;

  const st = stage(
    canvas,
    opts.reduce,
    (t, px, py) => frame(t, px, py),
    (w, h) => {
      camera.aspect = w / h;
      // keep about 13 units of width in view on narrow screens
      const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const narrow = camera.aspect < 1;
      baseZ = Math.max(15, (narrow ? 5.8 : 6.5) / (half * camera.aspect));
      baseX = narrow ? 1.5 : 0;
      lookY = narrow ? 3.4 : 1.4;
      scene.fog = new THREE.Fog(SKY, baseZ - 1, baseZ + 45);
      camera.updateProjectionMatrix();
    },
  );
  const { renderer } = st;
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.45;

  scene.add(new THREE.HemisphereLight(0xfaf1e6, 0x6c5d50, 1.1));
  const sun = new THREE.DirectionalLight(0xfff0dc, 2.2);
  sun.position.set(6, 9, -4);
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xf2e6d8, 0.8);
  fill.position.set(-6, 3, 8);
  scene.add(fill);

  // Sky glow low on the horizon.
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTexture([[0, "rgba(255,248,238,0.9)"], [1, "rgba(255,248,238,0)"]]), depthWrite: false, transparent: true, fog: false }));
  halo.scale.set(40, 16, 1);
  halo.position.set(3, 1.5, -45);
  scene.add(halo);

  // Sea.
  const seaGeo = new THREE.PlaneGeometry(160, 90, 110, 70);
  seaGeo.rotateX(-Math.PI / 2);
  const seaPos = seaGeo.attributes.position as THREE.BufferAttribute;
  const seaBase = Float32Array.from(seaPos.array as Float32Array);
  const sea = new THREE.Mesh(
    seaGeo,
    new THREE.MeshPhysicalMaterial({ color: 0x8a7765, roughness: 0.32, metalness: 0.05, clearcoat: 0.6, clearcoatRoughness: 0.35 }),
  );
  sea.position.set(0, -1.6, -20);
  scene.add(sea);

  // Rocks.
  const stone = (c: number) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95, metalness: 0, flatShading: false });
  const addRock = (seed: number, s: [number, number, number], p: [number, number, number], c: number, r = 0) => {
    const m = new THREE.Mesh(rock(seed, ...s), stone(c));
    m.position.set(...p);
    m.rotation.y = r;
    scene.add(m);
    return m;
  };
  // left cluster (the projector sits on the big one)
  addRock(1.3, [3.2, 1.2, 2.4], [-3.4, -2.1, 1.4], 0x8a7765, 0.4);
  addRock(4.1, [2.0, 0.85, 1.6], [-0.6, -2.35, 2.8], 0x9a8875, 1.2);
  addRock(7.7, [1.2, 0.6, 1.0], [-7.6, -1.7, 2.6], 0x6c5d50);
  // right outcrop (the film ribbon rises from it)
  addRock(2.9, [2.8, 2.1, 2.2], [5.6, -1.0, -1.5], 0x9a8875, 2.1);
  addRock(9.2, [1.4, 0.8, 1.2], [3.2, -1.8, 0.2], 0x8a7765, 0.7);
  // distant stacks in the haze
  addRock(5.5, [2.2, 3.6, 2.0], [-10, 0.2, -22], 0xbab0a7);
  addRock(6.6, [1.6, 2.4, 1.6], [12, -0.4, -28], 0xbab0a7);
  addRock(8.8, [1.0, 1.6, 1.0], [-2, -0.6, -34], 0xbab0a7);

  // Projector on the left rock, looking out to sea.
  const { proj, reels, glass, glow } = buildProjector();
  proj.scale.setScalar(0.66);
  proj.position.set(-0.7, -0.75, 2.9);
  proj.rotation.set(0, -0.9, 0);
  scene.add(proj);

  // Film ribbon curling up from the right rock.
  const curve = new THREE.CatmullRomCurve3(
    [
      [4.6, -0.2, -0.4],
      [5.6, 0.9, 0.4],
      [6.9, 1.6, -0.6],
      [6.4, 2.9, -1.6],
      [4.8, 3.2, -0.8],
      [4.4, 4.3, 0.2],
      [5.9, 5.0, -0.4],
      [7.6, 5.6, -1.4],
    ].map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    false,
    "centripetal",
  );
  const FRAMES = 14;
  const filmTex = filmTexture(opts.stills, FRAMES);
  const ribbonMat = new THREE.MeshPhysicalMaterial({ map: filmTex, side: THREE.DoubleSide, roughness: 0.38, metalness: 0.1, clearcoat: 0.8, clearcoatRoughness: 0.2 });
  const film = new THREE.Mesh(
    ribbon(curve, (t) => 0.62 * Math.min(1, t * 10, (1 - t) * 6 + 0.25), (t) => Math.sin(t * Math.PI * 1.4) * 1.1 + t * 1.6),
    ribbonMat,
  );
  scene.add(film);

  // Floating pebbles and the dark sphere.
  const floaters: { m: THREE.Mesh; y: number; ph: number; sp: number }[] = [];
  const pebble = (seed: number, s: number, p: [number, number, number], c: number) => {
    const m = new THREE.Mesh(rock(seed, s * 1.25, s * 0.7, s, 3, 0.18), new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0.05 }));
    m.position.set(...p);
    m.rotation.set(hash(seed, 1, 1) * 2, hash(seed, 2, 2) * 6, hash(seed, 3, 3) * 0.6);
    scene.add(m);
    floaters.push({ m, y: p[1], ph: seed * 1.7, sp: 0.5 + hash(seed, 4, 4) * 0.5 });
  };
  pebble(11, 0.42, [-0.4, 3.9, -2], 0xe3d3c1);
  pebble(12, 0.28, [1.4, 2.6, 1.0], 0xcdb69e);
  pebble(13, 0.2, [-2.2, 2.2, 2.4], 0xbab0a7);
  pebble(14, 0.34, [2.8, 4.6, -3.5], 0xf2e6d8);
  pebble(15, 0.16, [0.6, 1.5, 3.2], 0x9a8875);
  pebble(16, 0.24, [8.6, 3.2, -2.0], 0xcdb69e);
  const orb = new THREE.Mesh(
    new THREE.SphereGeometry(0.85, 64, 48),
    new THREE.MeshPhysicalMaterial({ color: 0x221b17, roughness: 0.18, metalness: 0.6, clearcoat: 1, clearcoatRoughness: 0.1 }),
  );
  orb.position.set(1.2, 5.0, -5);
  scene.add(orb);
  floaters.push({ m: orb, y: orb.position.y, ph: 0.3, sp: 0.35 });

  // Clouds.
  const clouds: { s: THREE.Sprite; x: number; sp: number }[] = [];
  const cloud = (seed: number, p: [number, number, number], w: number, o: number) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTexture(seed), depthWrite: false, transparent: true, opacity: o }));
    s.scale.set(w, w / 2, 1);
    s.position.set(...p);
    scene.add(s);
    clouds.push({ s, x: p[0], sp: 0.08 + hash(seed, 9, 9) * 0.1 });
  };
  cloud(1, [-3, 6.2, -12], 12, 0.9);
  cloud(2, [9, 7.5, -18], 16, 0.8);
  cloud(3, [-12, 4.2, -20], 14, 0.7);
  cloud(4, [3, 2.4, -26], 18, 0.6);
  cloud(5, [-6, 0.6, -6], 9, 0.45); // low mist over the left rocks
  cloud(6, [7.5, 0.2, -3], 8, 0.4);

  function frame(t: number, px: number, py: number) {
    // gentle swell
    for (let i = 0; i < seaPos.count; i++) {
      const x = seaBase[i * 3], z = seaBase[i * 3 + 2];
      seaPos.setY(i, Math.sin(x * 0.35 + t * 0.8) * 0.12 + Math.sin(z * 0.5 - t * 0.6 + x * 0.1) * 0.1);
    }
    seaPos.needsUpdate = true;
    if (t) seaGeo.computeVertexNormals();

    for (const f of floaters) {
      f.m.position.y = f.y + Math.sin(t * f.sp + f.ph) * 0.18;
      f.m.rotation.y += 0.002 * f.sp;
    }
    for (const c of clouds) c.s.position.x = c.x + Math.sin(t * c.sp * 0.3) * 1.5 + t * c.sp * 0.05;
    reels[0].rotation.z = t * 1.2;
    reels[1].rotation.z = t * 0.95;
    const flick = 0.85 + 0.15 * Math.sin(t * 31) * Math.sin(t * 7);
    glass.emissiveIntensity = 2.2 * (t ? flick : 1);
    glow.material.opacity = t ? flick : 1;
    filmTex.offset.x = -t * 0.012; // film slowly runs along the ribbon

    camera.position.set(baseX + px * 0.6, 2.1 - py * 0.3, baseZ);
    look.set(baseX * 0.8 + px * 0.2, lookY, 0);
    camera.lookAt(look);
    renderer.render(scene, camera);
  }

  filmTex.wrapS = THREE.RepeatWrapping;

  return {
    dispose() {
      st.dispose(scene);
      filmTex.dispose();
      pmrem.dispose();
    },
  };
}

/** Small sculpture for the lower panel: a looping glossy ribbon around a smooth stone. */
export function mountSculpture(canvas: HTMLCanvasElement, opts: { reduce: boolean }): Mounted {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0.6, 9);
  camera.lookAt(0, 0.2, 0);
  const group = new THREE.Group();
  scene.add(group);
  const st = stage(
    canvas,
    opts.reduce,
    (t, px, py) => {
      group.rotation.y = t * 0.25 + px * 0.4;
      group.rotation.x = py * 0.15;
      knot.position.y = 0.35 + Math.sin(t * 0.8) * 0.08;
      st.renderer.render(scene, camera);
    },
    (w, h) => {
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    },
  );
  const pmrem = new THREE.PMREMGenerator(st.renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.5;
  scene.add(new THREE.HemisphereLight(0xfaf1e6, 0x534133, 0.6));
  const key = new THREE.DirectionalLight(0xfff0dc, 1.4);
  key.position.set(3, 5, 4);
  scene.add(key);

  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * 1.5, Math.sin(a * 2) * 0.7 + 0.3, Math.sin(a) * 1.1 + Math.cos(a * 3) * 0.3));
  }
  const loop = new THREE.CatmullRomCurve3(pts, true, "centripetal");
  const knot = new THREE.Mesh(
    ribbon(loop, () => 0.55, (t) => t * Math.PI * 3, 400),
    new THREE.MeshPhysicalMaterial({ color: 0xb09a84, side: THREE.DoubleSide, roughness: 0.3, metalness: 0.45, clearcoat: 1, clearcoatRoughness: 0.2 }),
  );
  group.add(knot);
  const pebbleMesh = new THREE.Mesh(rock(3.3, 0.9, 0.5, 0.75, 4, 0.12), new THREE.MeshStandardMaterial({ color: 0x534133, roughness: 0.6 }));
  pebbleMesh.position.set(0.2, -1.1, 0.3);
  group.add(pebbleMesh);

  return {
    dispose() {
      st.dispose(scene);
      pmrem.dispose();
    },
  };
}
