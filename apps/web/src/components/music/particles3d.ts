import * as THREE from "three";
import { GPUComputationRenderer } from "three/examples/jsm/misc/GPUComputationRenderer.js";
import { makeCouple } from "./couple";

/**
 * "Portrait" Now-playing scene: an artist face made of GPU particles.
 * Technique after the user's particle brief (ping-pong position texture, curl-noise drift,
 * spring onto a target shape, cursor stirring, additive sphere-shaded point sprites), with the
 * target shape sampled from a portrait's brightness and everything recoloured to Davimaxx sand.
 * The bass pushes the face outward in a ripple and adds a horizontal scan glitch on hits.
 */
export function mountParticles(
  canvas: HTMLCanvasElement,
  portraitUrl: string,
  getLevels: () => [number, number, number],
  opts: { reduce: boolean; photo?: boolean },
) {
  const small = Math.min(innerWidth, innerHeight) < 700;
  const dance = portraitUrl === "couple"; // animated dancers on a piano instead of a still portrait
  const SIZE = dance ? (small ? 170 : 300) : small ? 160 : 384; // SIZE² particles
  const N = SIZE * SIZE;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance" });
  const dpr = Math.min(devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x0a0807, 1);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  const base = new THREE.Vector3(0, 0, 7.2);
  camera.position.copy(base);

  // ---------- GPU simulation ----------
  const gpu = new GPUComputationRenderer(SIZE, SIZE, renderer);
  if (small || /iP(hone|ad|od)/.test(navigator.userAgent)) gpu.setDataType(THREE.HalfFloatType);
  const pos0 = gpu.createTexture();
  const target = gpu.createTexture();
  const a0 = pos0.image.data as Float32Array;
  for (let i = 0; i < N; i++) {
    // Start as a random cloud: the face forms over the first seconds.
    a0[i * 4] = (Math.random() * 2 - 1) * 2.4;
    a0[i * 4 + 1] = (Math.random() * 2 - 1) * 2.4;
    a0[i * 4 + 2] = (Math.random() * 2 - 1) * 1.5;
    a0[i * 4 + 3] = 1;
  }

  const simShader = /* glsl */ `
    uniform float time;
    uniform float hz;
    uniform float mid;
    uniform sampler2D tTarget;
    uniform mat4 viewProj;
    uniform vec2 mouse;      // NDC
    uniform vec2 mouseVel;   // NDC per frame
    uniform float mouseOn;
    uniform float aspect;

    vec3 pot(vec3 p) {
      return vec3(
        sin(p.y * 1.7 + time * 0.31) + sin(p.z * 2.3 - time * 0.23) * 0.6,
        sin(p.z * 1.9 + time * 0.27) + sin(p.x * 2.1 + time * 0.19) * 0.6,
        sin(p.x * 1.5 - time * 0.29) + sin(p.y * 2.7 + time * 0.21) * 0.6);
    }
    vec3 curl(vec3 p) {
      const float e = 0.05;
      vec3 dx = vec3(e, 0., 0.), dy = vec3(0., e, 0.), dz = vec3(0., 0., e);
      vec3 px0 = pot(p - dx), px1 = pot(p + dx);
      vec3 py0 = pot(p - dy), py1 = pot(p + dy);
      vec3 pz0 = pot(p - dz), pz1 = pot(p + dz);
      return normalize(vec3(
        (py1.z - py0.z) - (pz1.y - pz0.y),
        (pz1.x - pz0.x) - (px1.z - px0.z),
        (px1.y - px0.y) - (py1.x - py0.x)) + 1e-5);
    }
    void main() {
      vec2 uv = gl_FragCoord.xy / resolution.xy;
      vec3 p = texture2D(texturePosition, uv).xyz;
      vec4 tg = texture2D(tTarget, uv);
      // Curl drift: faster with the mids, stronger for dim "dust" particles.
      p += curl(p * 1.4 + time * 0.05) * (0.0016 + mid * 0.004) * (1.2 - tg.w) * hz;
      // Spring onto the face.
      p += (tg.xyz - p) * 0.032 * hz;
      // Cursor stirring: particles near the pointer on screen follow its motion.
      if (mouseOn > 0.001) {
        vec4 c = viewProj * vec4(p, 1.0);
        vec2 s = c.xy / c.w;
        vec2 d = (s - mouse) * vec2(aspect, 1.0);
        float f = exp(-dot(d, d) * 40.0) * mouseOn;
        p.xy += mouseVel * f * c.w * 0.12;
        p.z += f * length(mouseVel) * 0.6;
      }
      gl_FragColor = vec4(p, 1.0);
    }`;
  const posVar = gpu.addVariable("texturePosition", simShader, pos0);
  gpu.setVariableDependencies(posVar, [posVar]);
  const su = posVar.material.uniforms;
  su.time = { value: 0 };
  su.hz = { value: 1 };
  su.mid = { value: 0 };
  su.tTarget = { value: null };
  su.viewProj = { value: new THREE.Matrix4() };
  su.mouse = { value: new THREE.Vector2(9, 9) };
  su.mouseVel = { value: new THREE.Vector2() };
  su.mouseOn = { value: 0 };
  su.aspect = { value: 1 };
  const err = gpu.init();
  if (err) throw new Error(err);

  // ---------- Points ----------
  const geo = new THREE.BufferGeometry();
  const refs = new Float32Array(N * 2);
  const rnd = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) {
    refs[i * 2] = ((i % SIZE) + 0.5) / SIZE;
    refs[i * 2 + 1] = (Math.floor(i / SIZE) + 0.5) / SIZE;
    for (let k = 0; k < 4; k++) rnd[i * 4 + k] = Math.random();
  }
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  geo.setAttribute("ref", new THREE.BufferAttribute(refs, 2));
  geo.setAttribute("random", new THREE.BufferAttribute(rnd, 4));
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      tPos: { value: null },
      tTarget: { value: null },
      time: { value: 0 },
      bass: { value: 0 },
      high: { value: 0 },
      glitch: { value: 0 },
      size: { value: (small ? 2.2 : 1.6) * dpr },
    },
    vertexShader: /* glsl */ `
      attribute vec2 ref;
      attribute vec4 random;
      uniform sampler2D tPos;
      uniform sampler2D tTarget;
      uniform float time, bass, high, glitch, size;
      varying float vLum;
      varying vec4 vRnd;
      float h(float n) { return fract(sin(n) * 43758.5453); }
      void main() {
        vec3 p = texture2D(tPos, ref).xyz;
        float lum = texture2D(tTarget, ref).w;
        // Bass: a ripple runs out from the centre of the face and pushes it toward the viewer.
        float r = length(p.xy);
        float wave = sin(r * 9.0 - time * 7.0) * 0.5 + 0.5;
        p.z += bass * (0.18 + 0.22 * wave) * (0.4 + lum);
        p.xy *= 1.0 + bass * 0.05 * (0.5 + random.x);
        // Scan glitch on hits: rows slide sideways (the streaks of the reference portrait).
        float row = floor(p.y * 38.0);
        float g = step(0.82, h(row + floor(time * 14.0))) * glitch;
        p.x += (h(row * 1.7 + floor(time * 14.0)) - 0.5) * g * 0.6;
        // Highs: fine shimmer.
        p += (random.xyz - 0.5) * high * 0.012;
        p *= mix(1.0, 1.35, pow(random.y, 150.0));
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float s = mix(0.45, 1.0, random.z) * (0.45 + lum * 0.9) * (1.0 + bass * 0.5 * lum);
        gl_PointSize = size * s * (7.0 / -mv.z);
        vLum = lum;
        vRnd = random;
      }`,
    fragmentShader: /* glsl */ `
      uniform float time, bass;
      varying float vLum;
      varying vec4 vRnd;
      void main() {
        vec2 c = gl_PointCoord * 2.0 - 1.0;
        float d = dot(c, c);
        if (d > 1.0) discard;
        // Sphere-shaded sprite (procedural matcap): soft light from the top left.
        vec3 n = vec3(c.x, -c.y, sqrt(1.0 - d));
        float shade = 0.35 + 0.65 * max(dot(n, normalize(vec3(-0.4, 0.5, 0.8))), 0.0);
        vec3 dim = vec3(0.42, 0.36, 0.31);   // #6c5d50
        vec3 hi = vec3(0.95, 0.90, 0.85);    // #f2e6d8
        vec3 col = mix(dim, hi, smoothstep(0.05, 0.9, vLum));
        // Sparse bronze sparkles (sand accent #cdb69e), twinkling.
        float spark = pow(vRnd.z, 60.0);
        col = mix(col, vec3(0.80, 0.71, 0.62) * 1.6, spark);
        float tw = 0.5 + (0.4 + sin(time * 4.0 + vRnd.y * 20.0)) * pow(vRnd.z, 10.0) * 2.5;
        float a = (0.10 + vLum * 0.32) * shade * (0.7 + tw * 0.3) * (1.0 + bass * 0.6);
        gl_FragColor = vec4(col * a, 1.0);
      }`,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  scene.add(points);

  // ---------- Target shape from the portrait ----------
  let ready = false;
  const couple = dance ? makeCouple(N) : null;
  if (couple) {
    su.tTarget.value = target;
    mat.uniforms.tTarget.value = target;
    ready = true;
  }
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    const cv = document.createElement("canvas");
    // Work at a modest size: real artist photos can be 960px+ and only the shape matters.
    const k = Math.min(1, 420 / Math.max(img.naturalWidth, img.naturalHeight));
    const W = (cv.width = Math.max(1, Math.round(img.naturalWidth * k)));
    const H = (cv.height = Math.max(1, Math.round(img.naturalHeight * k)));
    const g = cv.getContext("2d", { willReadFrequently: true })!;
    g.drawImage(img, 0, 0, W, H);
    const px = g.getImageData(0, 0, W, H).data;
    const lum = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) lum[i] = (px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11) / 255;
    if (opts.photo) isolateSubject(lum, W, H);
    const t = target.image.data as Float32Array;
    const height = 3.4;
    const width = (height * W) / H;
    for (let i = 0; i < N; i++) {
      let x = 0, y = 0, L = 0;
      if (Math.random() < 0.9) {
        // Rejection sampling: brighter pixels get more particles.
        for (let k = 0; k < 40; k++) {
          x = Math.random() * W;
          y = Math.random() * H;
          L = lum[(y | 0) * W + (x | 0)];
          if (L > 0.04 && Math.random() < Math.pow(L, 0.75)) break;
          L = 0;
        }
      }
      if (L === 0) {
        // Dust: a faint halo around the head.
        const a = Math.random() * Math.PI * 2;
        const rr = Math.sqrt(Math.random());
        t[i * 4] = Math.cos(a) * rr * width * 0.75;
        t[i * 4 + 1] = Math.sin(a) * rr * height * 0.55;
        t[i * 4 + 2] = (Math.random() - 0.5) * 0.6;
        t[i * 4 + 3] = 0.04 + Math.random() * 0.05;
        continue;
      }
      t[i * 4] = (x / W - 0.5) * width;
      t[i * 4 + 1] = (0.5 - y / H) * height;
      // Relief: bright areas (forehead, nose, cheeks) come forward.
      t[i * 4 + 2] = (L - 0.3) * 0.55 + (Math.random() - 0.5) * 0.03;
      t[i * 4 + 3] = L;
    }
    target.needsUpdate = true;
    su.tTarget.value = target;
    mat.uniforms.tTarget.value = target;
    ready = true;
  };
  if (!dance) img.src = portraitUrl;

  // ---------- Pointer (cursor stirring + gaze camera) ----------
  const mouse = new THREE.Vector2(9, 9);
  const prev = new THREE.Vector2(9, 9);
  let mouseOn = 0;
  let gx = 0;
  let gy = 0;
  const onMove = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    if (prev.x === 9) prev.copy(mouse);
    mouseOn = 1;
  };
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerdown", onMove);

  const fit = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    // Face 3.4 tall, 2.3 wide (piano + dancers 3.4 tall, 3.3 wide): fill most of the height, keep room for the caption.
    base.z = Math.max((dance ? 5.4 : 4.6) / (2 * tan), (dance ? 3.7 : 2.6) / (2 * tan * camera.aspect));
    base.y = dance ? -0.2 : -0.55;
    camera.updateProjectionMatrix();
    su.aspect.value = camera.aspect;
  };
  fit();
  const ro = new ResizeObserver(fit);
  ro.observe(canvas);

  const vp = new THREE.Matrix4();
  let last = performance.now();
  let raf = 0;
  let glitch = 0;
  let prevBass = 0;
  const t0 = performance.now();
  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const time = (now - t0) / 1000;
    const [bass, mid, high] = getLevels();

    // Gaze camera
    if (mouse.x !== 9 && !opts.reduce) {
      gx += (-mouse.x * 0.6 - gx) * 0.05;
      gy += (mouse.y * 0.5 - gy) * 0.05;
    }
    camera.position.set(base.x + gx, base.y + gy, base.z);
    camera.lookAt(0, base.y * 0.4, 0);
    camera.updateMatrixWorld();
    vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);

    if (bass > 0.7 && bass - prevBass > 0.08) glitch = 1;
    prevBass = bass;
    glitch *= 0.88;

    su.time.value = time;
    su.hz.value = opts.reduce ? 3 : dt * 60;
    su.mid.value = mid;
    su.viewProj.value.copy(vp);
    su.mouse.value.copy(mouse);
    su.mouseVel.value.set(mouse.x - prev.x, mouse.y - prev.y);
    su.mouseOn.value = mouseOn;
    prev.copy(mouse);
    mouseOn *= 0.92;
    if (couple) {
      couple.update(opts.reduce ? 0 : time, opts.reduce ? 0 : bass, target.image.data as Float32Array);
      target.needsUpdate = true;
    }
    if (ready) gpu.compute();

    mat.uniforms.tPos.value = gpu.getCurrentRenderTarget(posVar).texture;
    mat.uniforms.time.value = time;
    mat.uniforms.bass.value = opts.reduce ? 0 : bass;
    mat.uniforms.high.value = opts.reduce ? 0 : high;
    mat.uniforms.glitch.value = opts.reduce ? 0 : glitch;
    renderer.render(scene, camera);
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerdown", onMove);
    gpu.dispose();
    geo.dispose();
    mat.dispose();
    pos0.dispose();
    target.dispose();
    renderer.dispose();
  };
}

/**
 * Turns an ordinary artist photo or painted portrait into the "face in the dark" the particle
 * scene needs: the background (estimated from the picture's border) fades to black, contrast is
 * stretched, and a soft oval vignette keeps the head and shoulders in the centre.
 */
function isolateSubject(lum: Float32Array, W: number, H: number) {
  // Background tone = median of the outer border.
  const border: number[] = [];
  const m = Math.max(2, Math.round(Math.min(W, H) * 0.04));
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) if (x < m || y < m || x >= W - m || y >= H - m) border.push(lum[y * W + x]);
  border.sort((a, b) => a - b);
  const bg = border[border.length >> 1] ?? 0;

  // Contrast stretch between the 2nd and 98th percentiles.
  const sorted = Float32Array.from(lum).sort();
  const lo = sorted[Math.floor(sorted.length * 0.02)];
  const hi = sorted[Math.floor(sorted.length * 0.98)];
  const span = Math.max(0.05, hi - lo);
  const bgN = (bg - lo) / span;

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const L = Math.min(1, Math.max(0, (lum[i] - lo) / span));
      // How different from the background this pixel is: the subject stands out, the backdrop drops away.
      const sal = Math.min(1, Math.abs(L - bgN) * 2.2);
      // Oval vignette centred a little above the middle (where the face usually is).
      const dx = (x / W - 0.5) / 0.48;
      const dy = (y / H - 0.42) / 0.58;
      const vig = 1 - Math.min(1, Math.max(0, (Math.sqrt(dx * dx + dy * dy) - 0.55) / 0.45));
      // On a light backdrop (old studio photos) dark clothes and hair should glow too.
      const v = bgN > 0.55 ? Math.max(L, (1 - L) * 0.7) : L;
      lum[i] = Math.pow(v, 1.15) * (0.15 + 0.85 * sal) * vig * vig;
    }
  }
}
