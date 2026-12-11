import * as THREE from "three";

/*
 * The karaoke host's living portrait. The photo is drawn on a WebGL plane and a fragment
 * shader warps it locally: the jaw drops with the speech envelope (lip sync), the eyelids
 * blink, the head nods and tilts, the open hand gestures, and the red smoke drifts.
 * Coordinates below are pixels in the original 1312×1199 reference portrait.
 */

export type HostMode = "welcome" | "idle" | "listening" | "thinking" | "speaking";

const VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D map;
uniform float t, mouth, blink, nod, gesture, breathe, listen, speak, mOpen, mClose, mRound, mWide;
const vec2 IMG = vec2(1312.0, 1199.0);

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * noise(p); p *= 2.03; a *= 0.5; } return s; }
float ell(vec2 p, vec2 c, vec2 r) { return length((p - c) / r); }
float box(vec2 p, vec2 c, vec2 h, float soft) { vec2 d = abs(p - c) - h; float o = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); return 1.0 - smoothstep(-soft, soft, o); }
vec2 rot(vec2 p, vec2 pivot, float a) { float c = cos(a), s = sin(a); p -= pivot; return pivot + vec2(c * p.x - s * p.y, s * p.x + c * p.y); }

void main() {
  vec2 P = vec2(vUv.x, 1.0 - vUv.y) * IMG;
  // breathing: a tiny scale from the bottom centre
  vec2 base = vec2(660.0, 1199.0);
  P = base + (P - base) / (1.0 + breathe * 0.006);

  // the microphone and the hand holding it stay put
  float mic = max(box(P, vec2(445.0, 455.0), vec2(90.0, 115.0), 14.0), box(P, vec2(330.0, 880.0), vec2(150.0, 330.0), 20.0));
  float keep = 1.0 - mic;

  vec2 src = P;
  // head nod / tilt around the neck
  float headM = (1.0 - smoothstep(0.82, 1.0, ell(P, vec2(605.0, 265.0), vec2(250.0, 275.0)))) * keep;
  src = mix(src, rot(src, vec2(650.0, 540.0), -nod), headM);

  // ---- lips, in a frame aligned with the tilted mouth (x along the lips, y down across them)
  vec2 MC = vec2(590.0, 329.0);
  float MA = 0.255; // the mouth line rises 15 degrees to the right
  vec2 m = rot(src, MC, MA) - MC;
  vec2 sm = m;
  float wx = 1.0 - smoothstep(50.0, 74.0, abs(m.x));
  float lipZone = wx * (1.0 - smoothstep(42.0, 62.0, abs(m.y))) * keep;
  // closed lips (m, b, p): the upper lip slides down and the lower lip up over the teeth
  float up = 1.0 - smoothstep(0.0, 46.0, -m.y);
  float dn = 1.0 - smoothstep(0.0, 50.0, m.y);
  float closeAmt = clamp(mClose + mRound * 0.35, 0.0, 1.0);
  sm.y += m.y < 0.0 ? -closeAmt * 16.0 * up : closeAmt * 14.0 * dn;
  // rounded lips (o, u, w): narrower mouth, pushed forward; spread lips (i, e): wider
  sm.x *= 1.0 + mRound * 0.4 - mWide * 0.1;
  sm.y *= 1.0 + mRound * 0.15;
  sm = mix(m, sm, lipZone);
  src = rot(sm + MC, MC, -MA);

  // jaw drop (a, o): lower lip, teeth and beard slide down; the dark gap between the teeth opens
  float jx = smoothstep(505.0, 540.0, P.x) * (1.0 - smoothstep(705.0, 760.0, P.x));
  float jy = smoothstep(5.0, 12.0, m.y) * (1.0 - smoothstep(470.0, 540.0, P.y));
  src.y -= mOpen * 18.0 * jx * jy * keep;

  // blinks: pull the upper eyelid skin down over each eye
  float e1 = 1.0 - smoothstep(0.55, 1.0, ell(P, vec2(495.0, 246.0), vec2(36.0, 17.0)));
  float e2 = 1.0 - smoothstep(0.55, 1.0, ell(P, vec2(613.0, 196.0), vec2(34.0, 15.0)));
  src.y -= blink * (16.0 * e1 + 14.0 * e2) * keep;

  // the open hand gestures around the wrist
  float handM = (1.0 - smoothstep(0.7, 1.0, ell(P, vec2(790.0, 790.0), vec2(250.0, 205.0)))) * keep;
  src = mix(src, rot(src, vec2(1000.0, 930.0), -gesture), handM);

  vec2 uv = src / IMG;
  vec4 c = texture2D(map, vec2(uv.x, 1.0 - uv.y));

  // drifting smoke over the red background only
  float red = c.r - max(c.g, c.b);
  float bg = smoothstep(0.42, 0.7, red);
  vec2 q = P / 300.0;
  float s = fbm(q + vec2(t * 0.035, -t * 0.05) + fbm(q * 1.7 - t * 0.02));
  float puff = smoothstep(0.45, 0.95, s);
  // grade the red photo into the Davimaxx sand palette (warm black -> taupe -> sand)
  float lum = clamp(dot(c.rgb, vec3(0.62, 0.3, 0.08)) * 1.05, 0.0, 1.0);
  vec3 sand = mix(vec3(0.133, 0.106, 0.09), vec3(0.541, 0.467, 0.396), smoothstep(0.0, 0.45, lum));
  sand = mix(sand, vec3(0.89, 0.827, 0.757), smoothstep(0.45, 0.95, lum));
  c.rgb = sand;
  c.rgb += bg * puff * vec3(0.32, 0.28, 0.24) * (0.55 + speak * 0.35 + mouth * 0.25);

  // soft sand edge light while listening / speaking
  float edge = smoothstep(0.55, 1.05, length((vUv - 0.5) * vec2(1.0, 1.1)));
  c.rgb += edge * (listen * vec3(0.32, 0.28, 0.24) * (0.7 + 0.3 * sin(t * 4.0)) + speak * vec3(0.22, 0.19, 0.16) * (0.4 + mouth * 0.6));
  // soft vignette
  c.rgb *= 1.0 - 0.35 * smoothstep(0.45, 1.0, length(vUv - 0.5) * 1.4);
  gl_FragColor = vec4(c.rgb, 1.0);
}
`;

export function mountHost(
  canvas: HTMLCanvasElement,
  src: string,
  live: { mouth: { current: number }; shape: { current: { open: number; close: number; round: number; wide: number } }; mode: { current: HostMode } }, opts: { reduce: boolean; onReady: () => void }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const uniforms = {
    map: { value: null as THREE.Texture | null },
    t: { value: 0 },
    mouth: { value: 0 },
    blink: { value: 0 },
    nod: { value: 0 },
    gesture: { value: 0 },
    breathe: { value: 0 },
    listen: { value: 0 },
    speak: { value: 0 },
    mOpen: { value: 0 },
    mClose: { value: 0 },
    mRound: { value: 0 },
    mWide: { value: 0 },
  };
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  scene.add(mesh);
  new THREE.TextureLoader().load(src, (tex) => {
    tex.colorSpace = THREE.NoColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    uniforms.map.value = tex;
    opts.onReady();
  });

  const fit = () => renderer.setSize(canvas.clientWidth || 1, canvas.clientHeight || 1, false);
  fit();
  const ro = new ResizeObserver(fit);
  ro.observe(canvas);
  let visible = true;
  const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
  io.observe(canvas);

  let raf = 0;
  const t0 = performance.now();
  let nextBlink = 1.5;
  let blinkAt = -1;
  let modeSince = 0;
  let lastMode: HostMode = live.mode.current;
  let mouthS = 0, nodS = 0, gestS = 0, listenS = 0, speakS = 0;
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    if (!visible || !uniforms.map.value) return;
    const t = (now - t0) / 1000;
    const mode = live.mode.current;
    if (mode !== lastMode) {
      lastMode = mode;
      modeSince = t;
    }
    const m = opts.reduce ? 0 : live.mouth.current;
    mouthS += (m - mouthS) * 0.45;

    // blink every 2.5 to 5.5 s (double blink now and then)
    if (t > nextBlink) {
      blinkAt = t;
      nextBlink = t + 2.5 + Math.random() * 3 + (Math.random() < 0.15 ? -2.2 : 0);
    }
    const bt = (t - blinkAt) / 0.16;
    const blink = bt >= 0 && bt <= 1 ? Math.sin(bt * Math.PI) : 0;

    let nodT = Math.sin(t * 0.7) * 0.006;
    let gestT = Math.sin(t * 0.6) * 0.008;
    if (mode === "speaking") {
      nodT = Math.sin(t * 2.3) * 0.016 + mouthS * 0.012;
      gestT = Math.sin(t * 1.7) * 0.035 + Math.sin(t * 3.1) * 0.012;
    } else if (mode === "listening") {
      nodT = 0.022 + Math.sin(t * 1.1) * 0.005; // head tilted, attentive
      gestT = 0.01;
    } else if (mode === "thinking") {
      nodT = -0.014 + Math.sin(t * 0.9) * 0.004;
    } else if (mode === "welcome") {
      const w = Math.max(0, 1 - (t - modeSince) / 3);
      gestT = Math.sin(t * 5) * 0.06 * w + Math.sin(t * 0.6) * 0.008;
      nodT = Math.sin(t * 2) * 0.012;
    }
    if (opts.reduce) {
      nodT = 0;
      gestT = 0;
    }
    nodS += (nodT - nodS) * 0.08;
    gestS += (gestT - gestS) * 0.1;
    listenS += ((mode === "listening" ? 1 : 0) - listenS) * 0.08;
    speakS += ((mode === "speaking" ? 1 : 0) - speakS) * 0.08;

    uniforms.t.value = opts.reduce ? 0 : t;
    uniforms.mouth.value = mouthS;
    const sh = live.shape.current;
    uniforms.mOpen.value = opts.reduce ? 0 : sh.open;
    uniforms.mClose.value = opts.reduce ? 0 : sh.close;
    uniforms.mRound.value = opts.reduce ? 0 : sh.round;
    uniforms.mWide.value = opts.reduce ? 0 : sh.wide;
    uniforms.blink.value = opts.reduce ? 0 : blink;
    uniforms.nod.value = nodS;
    uniforms.gesture.value = gestS;
    uniforms.breathe.value = opts.reduce ? 0 : Math.sin(t * 1.3);
    uniforms.listen.value = listenS;
    uniforms.speak.value = speakS;
    renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(loop);

  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
    io.disconnect();
    uniforms.map.value?.dispose();
    mat.dispose();
    mesh.geometry.dispose();
    renderer.dispose();
  };
}
