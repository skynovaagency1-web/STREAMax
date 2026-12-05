import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { buildHeadset, textures } from "./headset3d";

/** Screen points (CSS px, relative to the canvas) of the parts the story's callouts point at. */
export type StoryPoints = { cushion: [number, number]; grill: [number, number]; cap: [number, number] };

type Key = { x: number; y: number; ry: number; rx: number; s: number; explode: number };
// Scroll keyframes (p = 0..1 through the story). Positions are in "half view widths" so they
// work on any screen; on portrait screens the headset stays centred and sits higher.
const KEYS: [number, Key][] = [
  [0.0, { x: 0, y: 0, ry: 0, rx: 0, s: 1, explode: 0 }],
  [0.1, { x: 0, y: 0, ry: 0.15, rx: 0.05, s: 1.02, explode: 0 }],
  [0.26, { x: 0.42, y: -0.02, ry: -0.95, rx: 0.08, s: 1.12, explode: 0 }],
  [0.38, { x: 0.4, y: 0, ry: -0.62, rx: 0.14, s: 1.05, explode: 0 }],
  [0.5, { x: 0.38, y: 0, ry: -0.72, rx: 0.16, s: 1.0, explode: 1 }],
  [0.6, { x: 0.38, y: 0, ry: -0.6, rx: 0.14, s: 1.0, explode: 1 }],
  [0.7, { x: 0.42, y: 0, ry: -0.55, rx: 0.1, s: 1.1, explode: 0 }],
  [0.8, { x: 0.42, y: 0, ry: -0.25, rx: 0.08, s: 1.1, explode: 0 }],
  [0.92, { x: 0, y: 0.04, ry: Math.PI * 2, rx: 0, s: 0.95, explode: 0 }],
  [1.0, { x: 0, y: 0.04, ry: Math.PI * 2, rx: 0, s: 0.95, explode: 0 }],
];
const smooth = (t: number) => t * t * (3 - 2 * t);
function keyAt(p: number): Key {
  for (let i = 0; i < KEYS.length - 1; i++) {
    const [p0, a] = KEYS[i];
    const [p1, b] = KEYS[i + 1];
    if (p <= p1) {
      const t = smooth(Math.min(1, Math.max(0, (p - p0) / (p1 - p0))));
      const o = {} as Key;
      (Object.keys(a) as (keyof Key)[]).forEach((k) => (o[k] = a[k] + (b[k] - a[k]) * t));
      return o;
    }
  }
  return KEYS[KEYS.length - 1][1];
}

/**
 * Scroll-driven headset for the Music home page (after the user's product-scroll reference):
 * the headset turns, slides aside, comes apart into its layers and spins back together as the
 * visitor scrolls. Our own model, copy and sand palette.
 */
export function mountHeadsetStory(
  canvas: HTMLCanvasElement,
  getProgress: () => number,
  onPoints: (pts: StoryPoints) => void,
  opts: { reduce: boolean },
) {
  const small = Math.min(innerWidth, innerHeight) < 700;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environment = env;
  scene.environmentIntensity = 0.75;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  scene.add(new THREE.HemisphereLight(0xfff4e6, 0x221b17, 0.5));
  const key = new THREE.DirectionalLight(0xfff1e0, 2.6);
  key.position.set(-5, 6, 6);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xcdb69e, 3.2);
  rim.position.set(6, 2, -6);
  scene.add(rim);

  const tex = textures();
  const { headset, cups, bear } = buildHeadset(tex);
  bear.visible = false; // clean product silhouette for the story
  headset.children.forEach((c) => {
    // hide the charm chain and tag too (small meshes on the left fork)
    if (c instanceof THREE.Mesh && c.position.x < -1.9 && c.position.y < -0.1 && c.position.z > 0.3) c.visible = false;
  });
  headset.position.y = 0.75;
  const pivot = new THREE.Group();
  pivot.add(headset);
  scene.add(pivot);

  // Rest positions of the layers we pull apart.
  const rest = cups.map((c) => ({
    cush: c.cush.position.x, grill: c.grill.position.x, disc: c.capDisc.position.x, ring: c.capRing.position.x, cup: c.cup.position.x,
  }));
  const right = cups.find((c) => c.side > 0)!;

  let vw = 1;
  let portrait = false;
  const fit = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    portrait = camera.aspect < 0.85;
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    camera.position.set(0, 0, Math.max(9.5 / (2 * tan), (portrait ? 6.8 : 9) / (2 * tan * camera.aspect)));
    camera.updateProjectionMatrix();
    vw = 2 * tan * camera.position.z * camera.aspect; // view width at z = 0
  };
  fit();
  const ro = new ResizeObserver(fit);
  ro.observe(canvas);

  const v = new THREE.Vector3();
  const toScreen = (o: THREE.Object3D): [number, number] => {
    o.getWorldPosition(v);
    v.project(camera);
    return [((v.x + 1) / 2) * canvas.clientWidth, ((1 - v.y) / 2) * canvas.clientHeight];
  };

  let p = 0;
  let raf = 0;
  let running = true;
  const t0 = performance.now();
  const tick = (now: number) => {
    if (!running) return;
    const target = getProgress();
    p += (target - p) * (opts.reduce ? 1 : 0.12);
    const k = keyAt(p);
    const f = (now - t0) / 1000;
    const idle = opts.reduce ? 0 : 1;
    pivot.position.set(portrait ? 0 : (k.x * vw) / 2, (portrait ? 0.9 : 0) + k.y * 6 + Math.sin(f * 1.2) * 0.06 * idle, 0);
    pivot.rotation.set(k.rx + Math.sin(f * 0.8) * 0.02 * idle, k.ry + Math.sin(f * 0.5) * 0.04 * idle, 0);
    pivot.scale.setScalar(k.s * (portrait ? 0.82 : 1));

    // Exploded view: each layer slides out along the cup's axis.
    const e = k.explode;
    cups.forEach((c, i) => {
      const r = rest[i];
      const s = c.side;
      c.cush.position.x = r.cush - s * 1.5 * e;
      c.grill.position.x = r.grill - s * 0.8 * e;
      c.capDisc.position.x = r.disc + s * 1.1 * e;
      c.capRing.position.x = r.ring + s * 0.75 * e;
      c.cush.rotation.x = e * 0.25 * s;
    });

    renderer.render(scene, camera);
    onPoints({ cushion: toScreen(right.cush), grill: toScreen(right.grill), cap: toScreen(right.capDisc) });
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);

  return {
    pause() {
      running = false;
      cancelAnimationFrame(raf);
    },
    resume() {
      if (running) return;
      running = true;
      raf = requestAnimationFrame(tick);
    },
    stop() {
      running = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          (Array.isArray(o.material) ? o.material : [o.material]).forEach((m: THREE.Material) => m.dispose());
        }
      });
      Object.values(tex).forEach((t) => t.dispose());
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
