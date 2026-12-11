import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

/**
 * "Vinyl" Now-playing scene: a real turntable in a dark listening room.
 * Walnut plinth, brushed platter with strobe dots, a record with grooves and a printed label,
 * a tonearm that swings over, drops the needle and tracks inward with the song, lifts on pause.
 * A warm spotlight beam with floating dust, a glint that turns with the light, bass ripples
 * running across the grooves, and the sleeve leaning behind. Davimaxx sand palette.
 */
export type TurntableState = { playing: boolean; progress: number };
export type TurntableTrack = { title: string; artist: string; album: string; from: string; to: string };

const RPM = 33.333;
const C = { black: 0x171210, warm: 0x221b17, walnut: 0x534133, taupe: 0x8a7765, sand: 0xcdb69e, cream: 0xf2e6d8 };

export function mountTurntable(
  canvas: HTMLCanvasElement,
  getLevels: () => [number, number, number],
  getState: () => TurntableState,
  track: TurntableTrack,
  opts: { reduce: boolean; displayFont: string; onReady?: () => void },
) {
  const small = Math.min(innerWidth, innerHeight) < 700;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(C.black);
  scene.fog = new THREE.Fog(C.black, 9, 22);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.35;

  const camera = new THREE.PerspectiveCamera(small ? 42 : 32, 1, 0.1, 60);

  // ---------- lights ----------
  scene.add(new THREE.HemisphereLight(0xfff1e0, 0x221b17, 0.35));
  const spot = new THREE.SpotLight(0xffe6c8, 60, 16, 0.42, 0.55, 1.6);
  spot.position.set(-0.6, 7.5, 0.6);
  spot.target.position.set(-0.4, 0, 0);
  spot.castShadow = true;
  spot.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  spot.shadow.bias = -0.0004;
  spot.shadow.radius = 6;
  scene.add(spot, spot.target);
  const rim = new THREE.DirectionalLight(0xcdb69e, 1.1);
  rim.position.set(5, 2.5, -5);
  scene.add(rim);

  // ---------- floor ----------
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(30, 64),
    new THREE.MeshStandardMaterial({ color: 0x1d1714, roughness: 0.85, metalness: 0 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.56;
  floor.receiveShadow = true;
  scene.add(floor);

  // ---------- turntable ----------
  const deck = new THREE.Group();
  scene.add(deck);

  const plinth = new THREE.Mesh(
    new RoundedBoxGeometry(4.8, 0.5, 3.7, 6, 0.09),
    new THREE.MeshPhysicalMaterial({ map: woodTexture(), roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.25 }),
  );
  plinth.position.y = -0.25;
  plinth.castShadow = plinth.receiveShadow = true;
  deck.add(plinth);

  // feet
  const footMat = new THREE.MeshStandardMaterial({ color: 0x2a221d, metalness: 0.6, roughness: 0.35 });
  for (const [x, z] of [[-2.05, -1.5], [2.05, -1.5], [-2.05, 1.5], [2.05, 1.5]]) {
    const f = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.08, 32), footMat);
    f.position.set(x, -0.52, z);
    deck.add(f);
  }

  // top plate
  const top = new THREE.Mesh(
    new RoundedBoxGeometry(4.62, 0.03, 3.52, 4, 0.06),
    new THREE.MeshStandardMaterial({ color: 0x2b231e, metalness: 0.2, roughness: 0.55 }),
  );
  top.position.y = 0.012;
  top.receiveShadow = true;
  deck.add(top);

  const CX = -0.45; // platter centre
  const CZ = 0.05;
  const brushed = new THREE.MeshStandardMaterial({ color: 0xbab0a7, metalness: 1, roughness: 0.32 });
  const platter = new THREE.Group();
  platter.position.set(CX, 0.03, CZ);
  deck.add(platter);
  const rimMesh = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.62, 0.16, 160, 1, true), new THREE.MeshStandardMaterial({ map: strobeTexture(), metalness: 0.9, roughness: 0.3 }));
  rimMesh.position.y = 0.08;
  platter.add(rimMesh);
  const platterTop = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.62, 0.02, 160), brushed);
  platterTop.position.y = 0.15;
  platterTop.castShadow = true;
  platter.add(platterTop);

  // record
  const RECORD_Y = 0.175;
  const recordTex = recordTexture(track, opts.displayFont);
  const record = new THREE.Mesh(
    new THREE.CylinderGeometry(1.52, 1.52, 0.03, 200),
    [
      new THREE.MeshPhysicalMaterial({ color: 0x0e0b0a, roughness: 0.4 }), // side
      new THREE.MeshPhysicalMaterial({ map: recordTex, roughness: 0.5, clearcoat: 0.45, clearcoatRoughness: 0.35, envMapIntensity: 0.25 }), // top
      new THREE.MeshPhysicalMaterial({ color: 0x0e0b0a, roughness: 0.4 }), // bottom
    ],
  );
  record.position.y = RECORD_Y;
  record.castShadow = true;
  record.receiveShadow = true;
  platter.add(record);
  const spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.18, 24), brushed);
  spindle.position.y = RECORD_Y + 0.08;
  platter.add(spindle);

  // glint: two opposite light wedges that stay put while the record turns
  const glint = new THREE.Mesh(
    new THREE.CircleGeometry(1.5, 96),
    new THREE.MeshBasicMaterial({ map: glintTexture(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.55 }),
  );
  glint.rotation.x = -Math.PI / 2;
  glint.position.set(CX, 0.03 + RECORD_Y + 0.017, CZ);
  deck.add(glint);

  // bass ripples across the grooves
  const ripples: { mesh: THREE.Mesh; age: number }[] = [];
  const rippleGeo = new THREE.RingGeometry(0.985, 1, 128);
  const spawnRipple = (strength: number) => {
    const mesh = new THREE.Mesh(
      rippleGeo,
      new THREE.MeshBasicMaterial({ color: C.cream, transparent: true, opacity: 0.35 * strength, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(CX, 0.03 + RECORD_Y + 0.019, CZ);
    mesh.scale.setScalar(0.55);
    deck.add(mesh);
    ripples.push({ mesh, age: 0 });
  };

  // ---------- tonearm ----------
  const P = new THREE.Vector3(1.55, 0, -1.15); // pivot
  const L = 2.42; // pivot -> stylus
  const armBase = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.14, 48), brushed);
  armBase.position.set(P.x, 0.08, P.z);
  armBase.castShadow = true;
  deck.add(armBase);
  const yaw = new THREE.Group();
  yaw.position.set(P.x, 0.4, P.z);
  deck.add(yaw);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.32, 24), brushed);
  post.position.y = -0.16;
  yaw.add(post);
  const pitch = new THREE.Group();
  yaw.add(pitch);
  const chrome = new THREE.MeshStandardMaterial({ color: 0xe3d3c1, metalness: 1, roughness: 0.18 });
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, L + 0.55, 24), chrome);
  tube.rotation.x = Math.PI / 2;
  tube.position.z = (L - 0.55) / 2 - 0.05;
  tube.castShadow = true;
  pitch.add(tube);
  const weight = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.28, 40), new THREE.MeshStandardMaterial({ color: 0x2b231e, metalness: 0.7, roughness: 0.3 }));
  weight.rotation.x = Math.PI / 2;
  weight.position.z = -0.62;
  weight.castShadow = true;
  pitch.add(weight);
  const shell = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.05, 0.36, 3, 0.02), new THREE.MeshStandardMaterial({ color: C.sand, metalness: 0.8, roughness: 0.25 }));
  shell.position.set(-0.02, -0.03, L);
  shell.castShadow = true;
  pitch.add(shell);
  const cart = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.16), new THREE.MeshStandardMaterial({ color: 0x120d0b, roughness: 0.5 }));
  cart.position.set(-0.02, -0.1, L);
  pitch.add(cart);
  const lift = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 12), brushed);
  lift.position.set(P.x + 0.45, 0.17, P.z + 0.35);
  deck.add(lift);
  const rest = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.34, 16), brushed);
  rest.position.set(P.x + 0.02, 0.17, P.z + 2.0);
  deck.add(rest);

  // tonearm angle for a given groove radius (bisection on the arm's sweep)
  const rCenter = new THREE.Vector2(CX, CZ);
  const stylusAt = (th: number) => new THREE.Vector2(P.x + L * Math.sin(th), P.z + L * Math.cos(th));
  const pointAt = Math.atan2(CX - P.x, CZ - P.z);
  const angleFor = (r: number) => {
    let a = pointAt; // closest to centre
    let b = 0; // resting, off the record
    for (let i = 0; i < 30; i++) {
      const m = (a + b) / 2;
      if (stylusAt(m).distanceTo(rCenter) < r) a = m;
      else b = m;
    }
    return (a + b) / 2;
  };
  const REST = 0.02;
  const LEAD_IN = angleFor(1.45);
  const RUN_OUT = angleFor(0.62);

  // ---------- sleeve behind ----------
  const sleeve = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 3.2, 0.03),
    [
      new THREE.MeshStandardMaterial({ color: 0x2b231e }),
      new THREE.MeshStandardMaterial({ color: 0x2b231e }),
      new THREE.MeshStandardMaterial({ color: 0x2b231e }),
      new THREE.MeshStandardMaterial({ color: 0x2b231e }),
      new THREE.MeshStandardMaterial({ map: sleeveTexture(track, opts.displayFont), roughness: 0.75 }),
      new THREE.MeshStandardMaterial({ color: 0x2b231e }),
    ],
  );
  sleeve.position.set(-2.2, 1.05, -3.6);
  sleeve.rotation.set(-0.12, 0.28, 0.03);
  sleeve.castShadow = true;
  scene.add(sleeve);

  // ---------- light beam + dust ----------
  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(2.6, 7.4, 64, 1, true),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: { uI: { value: 0.12 } },
      vertexShader: `varying float vY; varying vec3 vN; varying vec3 vV;
        void main(){ vY = position.y; vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `uniform float uI; varying float vY; varying vec3 vN; varying vec3 vV;
        void main(){ float h = clamp((3.7 - vY)/7.4, 0., 1.); float edge = pow(abs(dot(vN, vV)), 1.6);
        gl_FragColor = vec4(vec3(1.0,0.9,0.78) * uI * edge * smoothstep(0.0,0.25,h) * (1.0-0.55*h), 1.0); }`,
    }),
  );
  beam.position.set(-0.55, 3.7, 0.35);
  scene.add(beam);

  const DUST = small ? 260 : 520;
  const dustPos = new Float32Array(DUST * 3);
  const dustSeed = new Float32Array(DUST);
  for (let i = 0; i < DUST; i++) {
    const h = Math.random();
    const r = Math.sqrt(Math.random()) * 2.4 * (1 - h * 0.85);
    const a = Math.random() * Math.PI * 2;
    dustPos.set([-0.55 + Math.cos(a) * r, 0.2 + h * 6.5, 0.35 + Math.sin(a) * r], i * 3);
    dustSeed[i] = Math.random();
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  dustGeo.setAttribute("seed", new THREE.BufferAttribute(dustSeed, 1));
  const dustMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uT: { value: 0 }, uHigh: { value: 0 }, uPx: { value: renderer.getPixelRatio() } },
    vertexShader: `attribute float seed; uniform float uT; uniform float uPx; varying float vA; uniform float uHigh;
      void main(){ vec3 p = position;
        p.x += sin(uT*0.21 + seed*31.) * 0.18; p.z += cos(uT*0.17 + seed*17.) * 0.18;
        p.y += mod(uT*0.05*(0.3+seed) , 1.0) * 0.6 - 0.3;
        vec4 mv = modelViewMatrix*vec4(p,1.);
        float tw = 0.45 + 0.55*sin(uT*(1.0+seed*2.5) + seed*40.);
        vA = tw * (0.35 + uHigh*0.65);
        gl_PointSize = (1.2 + seed*2.2) * uPx * (6.0 / -mv.z);
        gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord-0.5); float a = smoothstep(0.5,0.0,d)*vA; gl_FragColor = vec4(1.0,0.92,0.82,a); }`,
  });
  scene.add(new THREE.Points(dustGeo, dustMat));

  // ---------- loop ----------
  const resize = () => {
    const w = canvas.clientWidth || innerWidth;
    const h = canvas.clientHeight || innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 0.8 ? 50 : small ? 42 : 30;
    // Frame the deck above the bottom panel and left of the "Up next" list on wide screens.
    if (w / h >= 0.8) camera.setViewOffset(w, h, w >= 1024 ? w * 0.09 : 0, h * 0.17, w, h);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  };
  resize();
  addEventListener("resize", resize);

  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const onMove = (e: PointerEvent) => {
    pointer.tx = (e.clientX / innerWidth) * 2 - 1;
    pointer.ty = (e.clientY / innerHeight) * 2 - 1;
  };
  addEventListener("pointermove", onMove);

  const start = performance.now();
  let last = start;
  let angle = 0;
  let rpm = 0;
  let arm = REST; // yaw
  let armLift = 1; // 1 = raised
  let lastBass = 0;
  let cool = 0;
  let raf = 0;
  let readyCalled = false;
  const target = new THREE.Vector3(-0.15, 0.1, 0);

  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = (now - start) / 1000;
    const [bass, mid, high] = getLevels();
    const { playing, progress } = getState();

    // intro: dolly in from high above
    const intro = opts.reduce ? 1 : easeOut(Math.min(1, t / 2.4));
    const portrait = camera.aspect < 0.8;
    const dist = (portrait ? 11.5 : 11) + (1 - intro) * 6;
    pointer.x += (pointer.tx - pointer.x) * 0.04;
    pointer.y += (pointer.ty - pointer.y) * 0.04;
    const orbit = (opts.reduce ? 0 : Math.sin(t * 0.07) * 0.22) + pointer.x * 0.25 - 0.32;
    const elev = 0.62 + (1 - intro) * 0.5 + pointer.y * 0.06;
    camera.position.set(Math.sin(orbit) * Math.cos(elev) * dist, Math.sin(elev) * dist, Math.cos(orbit) * Math.cos(elev) * dist);
    camera.lookAt(target.x, target.y - (portrait ? 0.6 : 0), target.z);

    // platter: spins up after the needle drop, coasts to a stop on pause
    const needleDown = armLift < 0.05;
    const wantSpin = playing && t > 1.2;
    rpm += ((wantSpin ? RPM : 0) - rpm) * Math.min(1, dt * (wantSpin ? 1.4 : 0.9));
    if (!opts.reduce) angle -= (rpm / 60) * Math.PI * 2 * dt;
    platter.rotation.y = angle;

    // tonearm: swing to the groove for this point in the song, then lower; lift when paused
    const groove = LEAD_IN + (RUN_OUT - LEAD_IN) * Math.min(1, Math.max(0, progress));
    const armTarget = playing && t > 0.9 ? groove : playing ? REST : arm;
    const near = Math.abs(arm - armTarget) < 0.01;
    arm += (armTarget - arm) * Math.min(1, dt * (needleDown ? 6 : 2.2));
    const liftTarget = playing && near && t > 0.9 ? 0 : 1;
    armLift += (liftTarget - armLift) * Math.min(1, dt * (liftTarget ? 5 : 2.4));
    yaw.rotation.y = arm;
    pitch.rotation.x = -armLift * 0.07 + (needleDown ? Math.sin(t * 9) * 0.0012 * (0.4 + bass) : 0);
    // groove height: stylus rests on the record when lowered
    yaw.position.y = 0.4 - (1 - armLift) * 0.02;

    // light, glint, dust
    const live = needleDown && playing ? 1 : 0.35;
    spot.intensity = 55 + bass * 30 * live;
    (beam.material as THREE.ShaderMaterial).uniforms.uI.value = 0.1 + bass * 0.08 * live;
    (glint.material as THREE.MeshBasicMaterial).opacity = 0.35 + mid * 0.35 * live;
    glint.rotation.z = Math.sin(t * 0.07) * 0.22 + pointer.x * 0.25;
    dustMat.uniforms.uT.value = opts.reduce ? 0 : t;
    dustMat.uniforms.uHigh.value = high * live;

    // bass ripples
    cool -= dt;
    if (!opts.reduce && live === 1 && bass > 0.55 && bass - lastBass > 0.08 && cool <= 0) {
      spawnRipple(Math.min(1, bass));
      cool = 0.22;
    }
    lastBass = bass;
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i];
      r.age += dt;
      const k = r.age / 1.4;
      r.mesh.scale.setScalar(0.55 + k * 0.95);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity *= 0.965;
      if (k >= 1) {
        deck.remove(r.mesh);
        (r.mesh.material as THREE.Material).dispose();
        ripples.splice(i, 1);
      }
    }

    renderer.render(scene, camera);
    if (!readyCalled) {
      readyCalled = true;
      opts.onReady?.();
    }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(raf);
    removeEventListener("resize", resize);
    removeEventListener("pointermove", onMove);
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
      for (const mat of mats) {
        for (const v of Object.values(mat)) if (v instanceof THREE.Texture) v.dispose();
        mat.dispose();
      }
    });
    pmrem.dispose();
    renderer.dispose();
  };
}

const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);

function canvasTex(size: number, draw: (g: CanvasRenderingContext2D, s: number) => void, srgb = true) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  draw(g, size);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Grooves, track gaps and a printed label. */
function recordTexture(track: TurntableTrack, font: string) {
  return canvasTex(2048, (g, s) => {
    const c = s / 2;
    g.fillStyle = "#0a0807";
    g.fillRect(0, 0, s, s);
    const R = c;
    const labelR = R * 0.33;
    // grooves
    for (let r = R * 0.985; r > labelR * 1.12; r -= 1.6) {
      const k = r / R;
      const gap = [0.88, 0.74, 0.61, 0.5].some((x) => Math.abs(k - x) < 0.006);
      const v = gap ? 28 : 14 + Math.random() * 10;
      g.strokeStyle = `rgb(${v},${v - 2},${v - 3})`;
      g.lineWidth = gap ? 1.6 : 0.9;
      g.beginPath();
      g.arc(c, c, r, 0, Math.PI * 2);
      g.stroke();
    }
    // lead-in and run-out smooth bands
    g.strokeStyle = "#171210";
    g.lineWidth = R * 0.02;
    g.beginPath();
    g.arc(c, c, R * 0.985, 0, Math.PI * 2);
    g.stroke();
    // label
    const lg = g.createRadialGradient(c, c, 0, c, c, labelR);
    lg.addColorStop(0, "#f2e6d8");
    lg.addColorStop(1, "#cdb69e");
    g.fillStyle = lg;
    g.beginPath();
    g.arc(c, c, labelR, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "rgba(83,65,51,.55)";
    g.lineWidth = 3;
    g.beginPath();
    g.arc(c, c, labelR * 0.92, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = "#534133";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `600 ${labelR * 0.2}px ${font}`;
    g.fillText("Davimaxx", c, c - labelR * 0.52);
    g.font = `${labelR * 0.085}px ui-monospace, monospace`;
    g.fillText("MUSIC · 33⅓ RPM · SIDE A", c, c - labelR * 0.32);
    g.font = `italic ${labelR * 0.15}px ${font}`;
    wrap(g, track.title, c, c + labelR * 0.36, labelR * 1.5, labelR * 0.16);
    g.font = `${labelR * 0.1}px ${font}`;
    g.fillText(track.artist, c, c + labelR * 0.7);
    g.fillStyle = "#0a0807";
    g.beginPath();
    g.arc(c, c, labelR * 0.06, 0, Math.PI * 2);
    g.fill();
  });
}

function wrap(g: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, lh: number) {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const t = line ? line + " " + w : w;
    if (g.measureText(t).width > max && line) {
      lines.push(line);
      line = w;
    } else line = t;
  }
  lines.push(line);
  const shown = lines.slice(0, 2);
  shown.forEach((l, i) => g.fillText(l, x, y + (i - (shown.length - 1) / 2) * lh));
}

function glintTexture() {
  return canvasTex(
    512,
    (g, s) => {
      const c = s / 2;
      g.translate(c, c);
      for (const base of [-0.5, Math.PI - 0.5]) {
        const grad = g.createRadialGradient(0, 0, s * 0.17, 0, 0, s * 0.5);
        grad.addColorStop(0, "rgba(255,240,222,0)");
        grad.addColorStop(0.35, "rgba(255,240,222,0.55)");
        grad.addColorStop(0.8, "rgba(255,240,222,0.35)");
        grad.addColorStop(1, "rgba(255,240,222,0)");
        g.fillStyle = grad;
        g.beginPath();
        g.moveTo(0, 0);
        g.arc(0, 0, s * 0.5, base - 0.16, base + 0.16);
        g.closePath();
        g.filter = "blur(10px)";
        g.fill();
      }
      g.filter = "none";
      g.globalCompositeOperation = "destination-out";
      g.beginPath();
      g.arc(0, 0, s * 0.17, 0, Math.PI * 2);
      g.fill();
    },
    true,
  );
}

function strobeTexture() {
  const t = canvasTex(1024, (g, s) => {
    g.fillStyle = "#8a7765";
    g.fillRect(0, 0, s, s);
    for (let row = 0; row < 3; row++) {
      const n = [180, 166, 152][row];
      for (let i = 0; i < n; i++) {
        g.fillStyle = "#e3d3c1";
        g.fillRect((i / n) * s, s * (0.18 + row * 0.25), (s / n) * 0.5, s * 0.12);
      }
    }
  });
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

function woodTexture() {
  return canvasTex(1024, (g, s) => {
    const base = g.createLinearGradient(0, 0, s, 0);
    base.addColorStop(0, "#4a3a2e");
    base.addColorStop(0.5, "#534133");
    base.addColorStop(1, "#46372c");
    g.fillStyle = base;
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 240; i++) {
      const y = Math.random() * s;
      const a = 0.03 + Math.random() * 0.07;
      g.strokeStyle = Math.random() < 0.5 ? `rgba(30,22,17,${a})` : `rgba(138,119,101,${a})`;
      g.lineWidth = 0.6 + Math.random() * 2.2;
      g.beginPath();
      g.moveTo(0, y);
      for (let x = 0; x <= s; x += 32) g.lineTo(x, y + Math.sin(x * 0.006 + i) * 6 + Math.sin(x * 0.02 + i * 2) * 1.5);
      g.stroke();
    }
  });
}

function sleeveTexture(track: TurntableTrack, font: string) {
  return canvasTex(1024, (g, s) => {
    const grad = g.createLinearGradient(0, 0, s, s);
    grad.addColorStop(0, track.from || "#534133");
    grad.addColorStop(1, track.to || "#cdb69e");
    g.fillStyle = grad;
    g.fillRect(0, 0, s, s);
    // an arc of concentric lines, like a sound wave seen from above
    g.strokeStyle = "rgba(242,230,216,.35)";
    for (let i = 0; i < 26; i++) {
      g.lineWidth = 1 + (i % 4 === 0 ? 1.5 : 0);
      g.beginPath();
      g.arc(s * 0.78, s * 0.3, 40 + i * 22, 0, Math.PI * 2);
      g.stroke();
    }
    g.fillStyle = "rgba(23,18,16,.82)";
    g.fillRect(0, s * 0.68, s, s * 0.32);
    g.fillStyle = "#f2e6d8";
    g.font = `${s * 0.026}px ui-monospace, monospace`;
    g.fillText("DAVIMAXX MUSIC", s * 0.07, s * 0.75);
    g.font = `italic ${s * 0.07}px ${font}`;
    g.fillText(track.album.length > 26 ? track.album.slice(0, 25) + "…" : track.album, s * 0.07, s * 0.85);
    g.font = `${s * 0.036}px ${font}`;
    g.fillText(track.artist, s * 0.07, s * 0.92);
  });
}
