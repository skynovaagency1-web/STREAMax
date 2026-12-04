import { describe, expect, it } from "vitest";
import { MUSIC_GLASS, MUSIC_GLASS_THEME, MUSIC_THEME, TV_THEME, contrast, over } from "./design";

const AA = 4.5;

describe("text contrast is at least 4.5:1", () => {
  for (const [name, t] of [["TV", TV_THEME], ["Music", MUSIC_THEME]] as const) {
    it(`${name}: text on page and cards`, () => {
      expect(contrast(t.fg, t.bg)).toBeGreaterThanOrEqual(AA);
      expect(contrast(t.soft, t.bg)).toBeGreaterThanOrEqual(AA);
      expect(contrast(t.fg, t.surface)).toBeGreaterThanOrEqual(AA);
      expect(contrast(t.soft, t.surface)).toBeGreaterThanOrEqual(AA);
      expect(contrast(t.accent, t.bg)).toBeGreaterThanOrEqual(AA);
    });
    it(`${name}: button text on the accent and gradient`, () => {
      expect(contrast(t.onAccent, t.accent)).toBeGreaterThanOrEqual(AA);
      expect(contrast(t.onAccent, t.gradientWorst)).toBeGreaterThanOrEqual(AA);
    });
  }
  it("Music: text on the dark glass panels", () => {
    const glass = over(MUSIC_GLASS.rgb, MUSIC_GLASS.alpha, MUSIC_THEME.bg);
    expect(contrast(MUSIC_GLASS_THEME.fg, glass)).toBeGreaterThanOrEqual(AA);
    expect(contrast(MUSIC_GLASS_THEME.soft, glass)).toBeGreaterThanOrEqual(AA);
    expect(contrast(MUSIC_GLASS_THEME.accent, glass)).toBeGreaterThanOrEqual(AA);
    expect(contrast(MUSIC_GLASS_THEME.onAccent, MUSIC_GLASS_THEME.gradientWorst)).toBeGreaterThanOrEqual(AA);
  });
});
