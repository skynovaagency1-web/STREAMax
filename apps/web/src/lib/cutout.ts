/**
 * Cut a person out of a photo, entirely in the browser (MediaPipe selfie segmentation,
 * Apache-2.0). The photo never leaves the device.
 */
const VERSION = "1.3.0";
const WASM = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VERSION}/wasm`;
const MODEL = "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite";

type Segmenter = import("@mediapipe/tasks-vision").ImageSegmenter;
let segmenter: Promise<Segmenter> | null = null;

function getSegmenter() {
  segmenter ??= (async () => {
    const { FilesetResolver, ImageSegmenter } = await import("@mediapipe/tasks-vision");
    const files = await FilesetResolver.forVisionTasks(WASM);
    const make = (delegate: "GPU" | "CPU") =>
      ImageSegmenter.createFromOptions(files, {
        baseOptions: { modelAssetPath: MODEL, delegate },
        runningMode: "IMAGE",
        outputConfidenceMasks: true,
        outputCategoryMask: false,
      });
    // CPU on purpose: the GPU delegate returns broken masks on some Macs (seen on a real selfie).
    return make("CPU");
  })();
  segmenter.catch(() => (segmenter = null));
  return segmenter;
}

export async function loadImage(file: Blob, max = 1100): Promise<HTMLCanvasElement> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return c;
}

/** Returns a transparent canvas holding only the person, cropped to them. */
export async function cutOut(photo: HTMLCanvasElement): Promise<HTMLCanvasElement> {
  const seg = await getSegmenter();
  const res = seg.segment(photo);
  // selfie_multiclass: 0 background, 1 hair, 2 body skin, 3 face skin, 4 clothes, 5 accessories.
  const masks = res.confidenceMasks;
  if (!masks || masks.length < 6) throw new Error("No mask");
  const mw = masks[0].width;
  const mh = masks[0].height;
  const ch = masks.map((mk) => mk.getAsFloat32Array());
  res.close();

  // The person = hair + skin + clothes. Accessories (caps, glasses, jewellery) count only
  // where they touch the person, so props in the photo (a hanging mic) are dropped.
  const n = mw * mh;
  const core = new Float32Array(n);
  for (let i = 0; i < n; i++) core[i] = ch[1][i] + ch[2][i] + ch[3][i] + ch[4][i];
  const R = 6;
  const near = new Uint8Array(n);
  for (let y = 0; y < mh; y++)
    for (let x = 0; x < mw; x++) {
      if (core[y * mw + x] < 0.5) continue;
      for (let dy = -R; dy <= R; dy += 2)
        for (let dx = -R; dx <= R; dx += 2) {
          const xx = x + dx, yy = y + dy;
          if (xx >= 0 && yy >= 0 && xx < mw && yy < mh) near[yy * mw + xx] = 1;
        }
    }

  // Mask at model resolution, sharpened a little.
  const m = document.createElement("canvas");
  m.width = mw;
  m.height = mh;
  const mctx = m.getContext("2d")!;
  const img = mctx.createImageData(mw, mh);
  for (let i = 0; i < n; i++) {
    const p = core[i] + (near[i] ? ch[5][i] : 0);
    const a = Math.min(1, Math.max(0, (p - 0.25) / 0.5));
    img.data[i * 4 + 3] = Math.round(a * 255);
  }
  mctx.putImageData(img, 0, 0);

  // Upscale the coarse 256px mask, then snap its edge to the photo with a guided filter
  // (edge-aware: the cut follows hair, shoulders and clothing instead of a blurry blob).
  const W = photo.width;
  const H = photo.height;
  const up = document.createElement("canvas");
  up.width = W;
  up.height = H;
  const u = up.getContext("2d")!;
  u.imageSmoothingQuality = "high";
  u.drawImage(m, 0, 0, W, H);
  const coarse = u.getImageData(0, 0, W, H).data;
  const pctx = photo.getContext("2d")!;
  const rgb = pctx.getImageData(0, 0, W, H);
  const N = W * H;
  const I = new Float32Array(N);
  const P = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    I[i] = (0.299 * rgb.data[i * 4] + 0.587 * rgb.data[i * 4 + 1] + 0.114 * rgb.data[i * 4 + 2]) / 255;
    P[i] = coarse[i * 4 + 3] / 255;
  }
  const r = Math.max(4, Math.round(Math.min(W, H) / 90));
  const q = guidedFilter(I, P, W, H, r, 1e-3);

  const out = document.createElement("canvas");
  out.width = W;
  out.height = H;
  const o = out.getContext("2d")!;
  for (let i = 0; i < N; i++) {
    const a = Math.min(1, Math.max(0, (q[i] - 0.2) / 0.6));
    rgb.data[i * 4 + 3] = Math.round(a * 255);
  }
  o.putImageData(rgb, 0, 0);

  // Crop to the person.
  const px = o.getImageData(0, 0, out.width, out.height).data;
  let x0 = out.width, y0 = out.height, x1 = 0, y1 = 0;
  for (let y = 0; y < out.height; y += 2)
    for (let x = 0; x < out.width; x += 2)
      if (px[(y * out.width + x) * 4 + 3] > 128) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  if (x1 <= x0 || y1 <= y0) throw new Error("No person found");
  const crop = document.createElement("canvas");
  crop.width = x1 - x0 + 1;
  crop.height = out.height - y0; // keep down to the bottom edge so the body runs off-frame
  crop.getContext("2d")!.drawImage(out, x0, y0, crop.width, crop.height, 0, 0, crop.width, crop.height);
  return crop;
}

/** Box mean over a (2r+1)^2 window, via a summed-area table. */
function boxMean(src: Float32Array, w: number, h: number, r: number): Float32Array {
  const sat = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) {
      row += src[y * w + x];
      sat[(y + 1) * (w + 1) + x + 1] = sat[y * (w + 1) + x + 1] + row;
    }
  }
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1);
      const sum = sat[y1 * (w + 1) + x1] - sat[y0 * (w + 1) + x1] - sat[y1 * (w + 1) + x0] + sat[y0 * (w + 1) + x0];
      out[y * w + x] = sum / ((y1 - y0) * (x1 - x0));
    }
  }
  return out;
}

/** Grey-guide guided filter (He et al.): refines mask P along the edges of image I. */
function guidedFilter(I: Float32Array, P: Float32Array, w: number, h: number, r: number, eps: number) {
  const n = w * h;
  const II = new Float32Array(n);
  const IP = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    II[i] = I[i] * I[i];
    IP[i] = I[i] * P[i];
  }
  const mI = boxMean(I, w, h, r), mP = boxMean(P, w, h, r), mII = boxMean(II, w, h, r), mIP = boxMean(IP, w, h, r);
  const A = new Float32Array(n);
  const B = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const varI = mII[i] - mI[i] * mI[i];
    const cov = mIP[i] - mI[i] * mP[i];
    A[i] = cov / (varI + eps);
    B[i] = mP[i] - A[i] * mI[i];
  }
  const mA = boxMean(A, w, h, r), mB = boxMean(B, w, h, r);
  const q = new Float32Array(n);
  for (let i = 0; i < n; i++) q[i] = mA[i] * I[i] + mB[i];
  return q;
}
