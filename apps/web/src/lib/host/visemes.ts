/* Text → mouth shapes over time. Each letter becomes a viseme with a duration; the speech's
 * word-boundary events re-align the timeline so the lips stay on the words being spoken. */

export interface Shape {
  open: number; // jaw/lips apart (a)
  close: number; // lips pressed together (m, b, p)
  round: number; // rounded lips (o, u, w)
  wide: number; // spread lips (i, e)
}

export const REST: Shape = { open: 0.05, close: 0.45, round: 0, wide: 0 };
export const IDLE: Shape = { open: 0, close: 0, round: 0, wide: 0 };

const V = (open: number, close: number, round: number, wide: number): Shape => ({ open, close, round, wide });

const VOWEL: Record<string, Shape> = {
  a: V(0.95, 0, 0, 0.1),
  e: V(0.55, 0, 0, 0.55),
  i: V(0.3, 0.05, 0, 0.95),
  y: V(0.3, 0.05, 0.2, 0.7),
  o: V(0.65, 0, 0.85, 0),
  u: V(0.25, 0.15, 1, 0),
};
const CONS: Record<string, Shape> = {
  m: V(0, 1, 0, 0),
  b: V(0, 1, 0, 0),
  p: V(0, 1, 0, 0),
  f: V(0.08, 0.7, 0, 0.2),
  v: V(0.08, 0.7, 0, 0.2),
  w: V(0.15, 0.2, 1, 0),
  l: V(0.4, 0, 0, 0.2),
  n: V(0.3, 0.1, 0, 0.2),
  t: V(0.3, 0.1, 0, 0.3),
  d: V(0.35, 0.1, 0, 0.3),
  s: V(0.18, 0.15, 0, 0.6),
  z: V(0.18, 0.15, 0, 0.6),
  c: V(0.25, 0.1, 0, 0.5),
  x: V(0.25, 0.1, 0, 0.5),
  j: V(0.25, 0.05, 0.5, 0.2),
  g: V(0.4, 0, 0, 0.1),
  k: V(0.4, 0, 0, 0.1),
  q: V(0.35, 0, 0.4, 0),
  r: V(0.4, 0, 0.2, 0.1),
  h: V(0.5, 0, 0, 0),
};

export interface Key {
  t: number; // ms from utterance start
  s: Shape;
  char: number; // index in the text
}

const strip = (c: string) => c.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Builds the mouth timeline for one utterance at the given speech rate. */
export function timeline(text: string, rate = 1): Key[] {
  const keys: Key[] = [];
  let t = 0;
  const lower = strip(text);
  for (let i = 0; i < lower.length; i++) {
    const c = lower[i];
    const nx = lower[i + 1] ?? "";
    let s: Shape | undefined;
    let d: number;
    if (c === "o" && nx === "u") {
      s = VOWEL.u; // French "ou"
      i++;
      d = 120;
    } else if (VOWEL[c]) {
      s = VOWEL[c];
      d = 95;
    } else if (CONS[c]) {
      // silent doubled letters are quick
      s = CONS[c];
      d = c === nx ? 25 : c === "h" ? 30 : CONS[c].close >= 1 ? 70 : 55;
    } else if (/[.!?…]/.test(c)) {
      s = REST;
      d = 260;
    } else if (/[,;:]/.test(c)) {
      s = REST;
      d = 160;
    } else if (/\s/.test(c)) {
      s = REST;
      d = 35;
    } else {
      continue;
    }
    keys.push({ t, s, char: i });
    t += d / rate;
  }
  keys.push({ t, s: REST, char: lower.length });
  return keys;
}

export const mix = (a: Shape, b: Shape, k: number): Shape => ({
  open: a.open + (b.open - a.open) * k,
  close: a.close + (b.close - a.close) * k,
  round: a.round + (b.round - a.round) * k,
  wide: a.wide + (b.wide - a.wide) * k,
});
