import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * "Liquid" Now-playing scene (three.js), for non-classical music.
 * A large, physically shaded headset floats among liquid-glass blobs: clear iridescent drops that
 * refract the scene (after the user's glass-drop poster) and frosted tinted blobs with soft light
 * (after the user's gradient-blob poster). Shapes only, Davimax sand palette, no text.
 * Timeline: slide in (0-700 ms), full 360° turn (700 ms-introMs), then float; blobs breathe with the bass.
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

  headset.position.y = 1.0;
  const pivot = new THREE.Group();
  pivot.add(headset);
  scene.add(pivot);

  // Soft contact shadow
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(6, 1.6),
    new THREE.MeshBasicMaterial({ map: tex.shadow, transparent: true, depthWrite: false, toneMapped: false }),
  );
  shadow.position.set(0, -2.4, -0.5);
  scene.add(shadow);

  // ---------- Liquid blobs ----------
  const detail = 4;
  const clear = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, transmission: 1, thickness: 1.4, roughness: 0.04, ior: 1.42,
    iridescence: 1, iridescenceIOR: 1.35, iridescenceThicknessRange: [180, 520],
    clearcoat: 1, clearcoatRoughness: 0.05, dispersion: 0.35, envMapIntensity: 1.3,
  });
  const frosted = (tint: number) =>
    new THREE.MeshPhysicalMaterial({
      color: tint, transmission: 1, thickness: 2.2, roughness: 0.5, ior: 1.3,
      attenuationColor: new THREE.Color(tint), attenuationDistance: 1.6,
      sheen: 0.6, sheenColor: new THREE.Color(0xfff4e6),
    });
  type Blob = { mesh: THREE.Mesh; base: Float32Array; orbit: THREE.Vector3; speed: number; phase: number; size: number; front: boolean; k: number };
  const blobs: Blob[] = [];
  const specs: [number, number, number, number, THREE.Material, boolean][] = [
    // x, y, z, size, material, in front of the headset
    [-3.6, 1.7, 1.2, 0.85, clear, true],
    [3.3, 1.9, 0.6, 0.6, clear, true],
    [3.4, -1.2, 1.8, 0.95, clear, true],
    [-3.2, -2.0, 2.2, 0.55, clear, true],
    [0.4, 2.9, -1.2, 0.35, clear, false],
    [-4.6, -0.4, -2.5, 1.5, frosted(0xcdb69e), false],
    [4.8, 0.2, -2.8, 1.7, frosted(0x8a7765), false],
    [2.6, 3.4, -2.2, 1.2, frosted(0xe3d3c1), false],
  ];
  for (const [x, y, z, size, mat, front] of specs) {
    // Merge the icosahedron's split vertices so normals are smooth (no facets) after deforming.
    const ico = new THREE.IcosahedronGeometry(1, detail);
    ico.deleteAttribute("normal");
    ico.deleteAttribute("uv");
    const geo = mergeVertices(ico);
    ico.dispose();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(size);
    scene.add(mesh);
    blobs.push({
      mesh,
      base: Float32Array.from(geo.attributes.position.array as Float32Array),
      orbit: new THREE.Vector3(x, y, z),
      speed: 0.15 + Math.random() * 0.2,
      phase: Math.random() * 10,
      size,
      front,
      k: Math.random() * 10,
    });
  }

  const fit = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    // Headset ~5.6 units tall, ~6 wide (with charms): keep it about half the screen, fully inside.
    camera.position.z = Math.max(9.6 / (2 * tan), 7.4 / (2 * tan * (w / h)));
    camera.updateProjectionMatrix();
    const dist = camera.position.z - backdrop.position.z;
    const vh = 2 * Math.tan((camera.fov * Math.PI) / 360) * dist;
    backdrop.scale.set(vh * camera.aspect * 1.1, vh * 1.1, 1);
  };
  fit();
  const ro = new ResizeObserver(fit);
  ro.observe(canvas);

  const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const out = (x: number) => 1 - Math.pow(1 - x, 3);
  const start = opts.startAt ?? performance.now();
  const rest = -0.45;
  const v = new THREE.Vector3();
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

    // Blobs drift, wobble and swell with the bass .
    const reshape = !opts.reduce;
    for (const b of blobs) {
      const k = s * b.speed + b.phase;
      b.mesh.position.set(b.orbit.x + Math.sin(k) * 0.35, b.orbit.y + Math.cos(k * 1.3) * 0.3, b.orbit.z + Math.sin(k * 0.7) * 0.25);
      b.mesh.rotation.set(k * 0.3, k * 0.4, 0);
      // Bass: the blob swells; mids: it wobbles faster and deeper; highs: fine surface ripples.
      b.mesh.scale.setScalar(b.size * (1 + bass * (b.front ? 0.18 : 0.08)));
      b.k += (0.004 + mid * 0.035) * b.speed * 6;
      if (!reshape) continue;
      const pos = b.mesh.geometry.attributes.position as THREE.BufferAttribute;
      const arr = pos.array as Float32Array;
      const amp = 0.14 + bass * 0.28 + mid * 0.1;
      const kk = b.k;
      for (let i = 0; i < arr.length; i += 3) {
        v.set(b.base[i], b.base[i + 1], b.base[i + 2]);
        const n =
          Math.sin(v.x * 1.7 + kk * 1.9) * Math.sin(v.y * 2.1 + kk * 1.3) * Math.sin(v.z * 1.4 + kk * 0.9) +
          0.5 * Math.sin(v.x * 3.1 - kk * 1.1 + v.y * 2.3) +
          high * 0.35 * Math.sin(v.x * 9 + kk * 6) * Math.sin(v.y * 8 - kk * 5);
        const d = 1 + amp * n;
        // Pebble shapes rather than spheres.
        arr[i] = v.x * d * 1.18;
        arr[i + 1] = v.y * d * 0.92;
        arr[i + 2] = v.z * d;
      }
      pos.needsUpdate = true;
      b.mesh.geometry.computeVertexNormals();
    }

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

function textures() {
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
