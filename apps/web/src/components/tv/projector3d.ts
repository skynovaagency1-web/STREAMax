import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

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

/**
 * A vintage cinema projector (two spoked reels, film loop, lamp house with vents, lens barrel)
 * rendered in the top-right corner of the TV hall. Its lens glows and flickers, the reels turn,
 * and it reports where the lens sits on the page so the light beam can start from it.
 */
export function mountProjector(
  canvas: HTMLCanvasElement,
  onLens: (x: number, y: number) => void,
  opts: { reduce: boolean },
) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.35;
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
  camera.position.set(0.2, 0.9, 8.6);
  camera.lookAt(0, 0.5, 0);

  // Warm key from above-front, and the screen's light bouncing back onto the projector's left side.
  scene.add(new THREE.HemisphereLight(0xfff1e0, 0x120d0b, 0.35));
  const key = new THREE.DirectionalLight(0xffe9d2, 1.6);
  key.position.set(2, 5, 4);
  scene.add(key);
  const bounce = new THREE.DirectionalLight(0xf2e6d8, 2.4);
  bounce.position.set(-6, 0.5, 2);
  scene.add(bounce);

  const body = new THREE.MeshPhysicalMaterial({ color: 0x3a2d25, metalness: 0.55, roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.3 });
  const trim = new THREE.MeshPhysicalMaterial({ color: 0xcdb69e, metalness: 1, roughness: 0.25 });
  const steel = new THREE.MeshPhysicalMaterial({ color: 0xd9cbbb, metalness: 1, roughness: 0.2 });
  const black = new THREE.MeshStandardMaterial({ color: 0x120d0b, roughness: 0.5, metalness: 0.3 });
  const film = new THREE.MeshStandardMaterial({ color: 0x1c1512, roughness: 0.35, metalness: 0.1 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xfff1dc, emissive: 0xfff0d8, emissiveIntensity: 2.4, roughness: 0.05, metalness: 0 });

  const proj = new THREE.Group();
  scene.add(proj);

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

  // Face down-left towards the screen, three-quarter view.
  proj.rotation.set(0.05, 0.55, 0.12);

  const v = new THREE.Vector3();
  let w = 1;
  let h = 1;
  const report = () => {
    proj.updateMatrixWorld(true);
    lens.getWorldPosition(v);
    v.project(camera);
    const r = canvas.getBoundingClientRect();
    onLens(r.left + ((v.x + 1) / 2) * w, r.top + ((1 - v.y) / 2) * h);
  };
  const fit = () => {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    report();
  };
  fit();
  const ro = new ResizeObserver(fit);
  ro.observe(canvas);

  let raf = 0;
  const t0 = performance.now();
  const tick = (now: number) => {
    const f = (now - t0) / 1000;
    if (!opts.reduce) {
      reels[0].rotation.z = f * 1.6;
      reels[1].rotation.z = f * 1.25;
      const flick = 0.9 + 0.1 * Math.sin(f * 47) * Math.sin(f * 13);
      glass.emissiveIntensity = 2.4 * flick;
      glow.material.opacity = flick;
      proj.position.y = Math.sin(f * 24) * 0.004; // motor hum
    }
    renderer.render(scene, camera);
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);

  return {
    report,
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          (Array.isArray(o.material) ? o.material : [o.material]).forEach((m: THREE.Material) => m.dispose());
        }
      });
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
