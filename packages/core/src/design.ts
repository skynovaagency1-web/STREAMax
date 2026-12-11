/**
 * Davimaxx design tokens (Davigoo palette + the sand/stone tones of the reference photo).
 * apps/web/src/app/globals.css uses the same values; design.test.ts checks text contrast.
 *
 * Davimaxx TV: deep warm black with sand light. Davimaxx Music: a light sand room with dark taupe glass.
 */
export interface Theme {
  bg: string;
  surface: string;
  fg: string;
  soft: string;
  accent: string;
  onAccent: string;
  /** Darkest colour of the button gradient (where its text is hardest to read). */
  gradientWorst: string;
}

export const TV_THEME: Theme = {
  bg: "#0A0908",
  surface: "#15120F",
  fg: "#F2E6D8",
  soft: "#BAB0A7",
  accent: "#C9B6A2",
  onAccent: "#0A0908",
  gradientWorst: "#9A8875",
};

export const MUSIC_THEME: Theme = {
  // Page colour after the light veil over the sand-room picture.
  bg: "#D8CDC1",
  surface: "#CFC2B5",
  fg: "#221B17",
  soft: "#4B3F36",
  accent: "#534133",
  onAccent: "#F2E6D8",
  gradientWorst: "#6C5D50",
};

/** Dark taupe frosted glass on the Music page: rgba(52, 40, 32, 0.8) over the page. */
export const MUSIC_GLASS = { rgb: [52, 40, 32] as const, alpha: 0.8 };
export const MUSIC_GLASS_THEME = {
  fg: "#F4EBE1",
  soft: "#D4C6B8",
  accent: "#E3D3C1",
  onAccent: "#221B17",
  gradientWorst: "#9A8875",
};

function channel(c: number) {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
}

export function luminance([r, g, b]: readonly number[]): number {
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** WCAG contrast ratio between two colours (1 to 21). */
export function contrast(a: string | readonly number[], b: string | readonly number[]): number {
  const la = luminance(typeof a === "string" ? hexToRgb(a) : a);
  const lb = luminance(typeof b === "string" ? hexToRgb(b) : b);
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

/** A translucent colour laid over a solid one. */
export function over(top: readonly number[], alpha: number, bottom: string): number[] {
  const b = hexToRgb(bottom);
  return top.map((c, i) => Math.round(c * alpha + b[i] * (1 - alpha)));
}
