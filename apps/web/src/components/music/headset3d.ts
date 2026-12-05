import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/**
 * Real-time 3D headset for the "Now playing" stage (three.js).
 * Original model built from primitives in the Davimax sand palette.
 * Timeline: slide in (0-700 ms), full 360° turn (700-1900 ms), then float and pulse with the bass.
 */
export function mountHeadset(
  canvas: HTMLCanvasElement,
  getBass: () => number,
  opts: { introMs: number; reduce: boolean; startAt?: number },
) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0.2, 11);

  scene.add(new THREE.HemisphereLight(0xf2e6d8, 0x3c2a21, 0.9));
  const key = new THREE.DirectionalLight(0xfff1e0, 2.2);
  key.position.set(-4, 5, 6);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xcdb69e, 1.6);
  rim.position.set(5, 2, -5);
  scene.add(rim);

  // Materials
  const metal = new THREE.MeshStandardMaterial({ color: 0xd9c8b4, metalness: 0.9, roughness: 0.28 });
  const shell = new THREE.MeshStandardMaterial({ color: 0x9a8875, metalness: 0.35, roughness: 0.45 });
  const knit = new THREE.MeshStandardMaterial({ color: 0xcdb69e, roughness: 0.9, map: knitTexture() });
  const leather = new THREE.MeshStandardMaterial({ color: 0x9a8875, roughness: 0.75 });
  const cushion = new THREE.MeshPhysicalMaterial({ color: 0xcdb69e, roughness: 0.8, sheen: 1, sheenColor: new THREE.Color(0xf2e6d8), sheenRoughness: 0.6 });
  const driver = new THREE.MeshStandardMaterial({ color: 0x3c2a21, roughness: 0.6 });
  const plush = new THREE.MeshStandardMaterial({ color: 0x534133, roughness: 1 });
  const muzzle = new THREE.MeshStandardMaterial({ color: 0x8a7765, roughness: 1 });

  const headset = new THREE.Group();

  // Headband: knitted top over a leather underside.
  const band = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.2, 32, 120, Math.PI), knit);
  band.position.y = -0.1;
  headset.add(band);
  const under = new THREE.Mesh(new THREE.TorusGeometry(1.56, 0.12, 24, 120, Math.PI), leather);
  under.position.y = -0.1;
  headset.add(under);

  for (const side of [-1, 1]) {
    // Slider
    const slider = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.55, 8, 16), metal);
    slider.position.set(side * 1.75, -0.45, 0);
    headset.add(slider);
    // Yoke ring around the cup
    const yoke = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.07, 16, 64), metal);
    yoke.rotation.y = Math.PI / 2;
    yoke.position.set(side * 1.86, -1.55, 0);
    headset.add(yoke);
    // Cup shell
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.42, 64), shell);
    cup.rotation.z = Math.PI / 2;
    cup.position.set(side * 1.98, -1.55, 0);
    headset.add(cup);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.06, 64), metal);
    cap.rotation.z = Math.PI / 2;
    cap.position.set(side * 2.21, -1.55, 0);
    headset.add(cap);
    // Ear cushion and driver, facing inwards
    const pad = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.27, 32, 64), cushion);
    pad.rotation.y = Math.PI / 2;
    pad.position.set(side * 1.62, -1.55, 0);
    headset.add(pad);
    const mesh = new THREE.Mesh(new THREE.CircleGeometry(0.5, 48), driver);
    mesh.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
    mesh.position.set(side * 1.7, -1.55, 0);
    headset.add(mesh);
  }

  // Charm: a short chain and a round Davimax tag hanging from the left side.
  const chain = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const link = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.018, 8, 16), metal);
    link.position.set(-1.98, -0.25 - i * 0.11, 0.28);
    link.rotation.y = i % 2 ? Math.PI / 2 : 0;
    chain.add(link);
  }
  const tag = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.04, 40),
    [metal, new THREE.MeshStandardMaterial({ map: tagTexture(), roughness: 0.5 }), metal],
  );
  tag.rotation.x = Math.PI / 2;
  tag.position.set(-1.98, -0.95, 0.3);
  chain.add(tag);
  headset.add(chain);

  // Small bear sitting on the band.
  const bear = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 16), plush);
  body.scale.set(1, 1.1, 0.9);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), plush);
  head.position.y = 0.33;
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 12), muzzle);
  snout.position.set(0, 0.3, 0.17);
  bear.add(body, head, snout);
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), plush);
    ear.position.set(s * 0.15, 0.5, 0);
    bear.add(ear);
  }
  bear.position.set(0.95, 1.62, 0.05);
  bear.rotation.z = -0.4;
  headset.add(bear);

  headset.position.y = 0.55;
  const pivot = new THREE.Group();
  pivot.add(headset);
  scene.add(pivot);

  const fit = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  fit();
  const ro = new ResizeObserver(fit);
  ro.observe(canvas);

  const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const out = (x: number) => 1 - Math.pow(1 - x, 3);
  const start = opts.startAt ?? performance.now();
  const rest = -0.45; // three-quarter view, like the reference
  let raf = 0;
  const tick = (now: number) => {
    const t = now - start;
    const bass = getBass();
    if (opts.reduce) {
      pivot.rotation.y = rest;
    } else if (t < 700) {
      const k = out(t / 700);
      pivot.position.x = (1 - k) * 7;
      pivot.rotation.z = (1 - k) * -0.35;
      pivot.rotation.y = rest;
    } else if (t < opts.introMs) {
      pivot.position.x = 0;
      pivot.rotation.z = 0;
      pivot.rotation.y = rest + ease((t - 700) / (opts.introMs - 700)) * Math.PI * 2;
    } else {
      const s = (t - opts.introMs) / 1000;
      pivot.rotation.y = rest + Math.sin(s * 0.5) * 0.25;
      pivot.position.y = Math.sin(s * 1.4) * 0.12;
      pivot.rotation.x = Math.sin(s * 0.9) * 0.04;
    }
    pivot.scale.setScalar(1 + bass * 0.045);
    renderer.render(scene, camera);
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
        mats.forEach((mm: THREE.Material & { map?: THREE.Texture | null }) => {
          mm.map?.dispose();
          mm.dispose();
        });
      }
    });
    env.dispose();
    pmrem.dispose();
    renderer.dispose();
  };
}

function knitTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  g.fillStyle = "#cdb69e";
  g.fillRect(0, 0, 64, 64);
  g.strokeStyle = "rgba(242,230,216,0.55)";
  g.lineWidth = 2;
  for (let i = -64; i < 128; i += 8) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i + 64, 64);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(24, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function tagTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = "#221b17";
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = "#f2e6d8";
  g.font = "600 84px Georgia, serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("D", 64, 70);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
