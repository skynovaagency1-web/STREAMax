import { describe, expect, it } from "vitest";
import { routeRequest, productForHost } from "./products";
import { titleAccess, trackAccess, activePurchase, NO_ENTITLEMENTS, RENTAL_HOURS } from "./access";
import { buildStatement, saleSplit, isValidTip } from "./statements";
import { TRACKS, ALBUMS, ARTISTS, PLAYLISTS, getTrack } from "./music";
import { TITLES, publicTitle } from "./catalog";

const both = { music: true, tv: true };

describe("productForHost", () => {
  it("maps hosts to products", () => {
    expect(productForHost("music.davimaxx.com")).toBe("music");
    expect(productForHost("tv.davimaxx.com")).toBe("tv");
    expect(productForHost("localhost:3000")).toBeNull();
    expect(productForHost("streamax.skynovaagency.workers.dev")).toBeNull();
  });
});

describe("routeRequest", () => {
  it("serves music pages from /music on the music host", () => {
    expect(routeRequest("music.davimaxx.com", "/", both)).toEqual({ type: "rewrite", path: "/music" });
    expect(routeRequest("music.davimaxx.com", "/artist/frederic-chopin", both)).toEqual({
      type: "rewrite",
      path: "/music/artist/frederic-chopin",
    });
  });
  it("leaves shared pages alone", () => {
    expect(routeRequest("music.davimaxx.com", "/login", both)).toEqual({ type: "next" });
    expect(routeRequest("music.davimaxx.com", "/api/checkout", both)).toEqual({ type: "next" });
  });
  it("sends music links on the TV host to the music host", () => {
    expect(routeRequest("tv.davimaxx.com", "/music/artist/x", both)).toEqual({
      type: "redirect",
      url: "https://music.davimaxx.com/artist/x",
    });
  });
  it("lets Music launch without TV", () => {
    const musicOnly = { music: true, tv: false };
    expect(routeRequest("tv.davimaxx.com", "/", musicOnly)).toEqual({ type: "rewrite", path: "/soon/tv" });
    expect(routeRequest("localhost", "/", musicOnly)).toEqual({ type: "rewrite", path: "/music" });
    expect(routeRequest("music.davimaxx.com", "/", musicOnly)).toEqual({ type: "rewrite", path: "/music" });
  });
  it("lets TV run without Music", () => {
    const tvOnly = { music: false, tv: true };
    expect(routeRequest("music.davimaxx.com", "/", tvOnly)).toEqual({ type: "rewrite", path: "/soon/music" });
    expect(routeRequest("localhost", "/music", tvOnly)).toEqual({ type: "rewrite", path: "/soon/music" });
    expect(routeRequest("localhost", "/", tvOnly)).toEqual({ type: "next" });
  });
});

describe("access", () => {
  const ppv = TITLES.find((t) => t.ppv)!;
  const now = new Date("2026-12-04T12:00:00Z");

  it("locks pay-per-view titles without a plan or purchase", () => {
    expect(titleAccess(NO_ENTITLEMENTS, ppv, now)).toBe("locked");
  });
  it("unlocks a rental for 48 hours only", () => {
    const e = { ...NO_ENTITLEMENTS, purchases: [{ titleId: ppv.id, kind: "rent" as const, at: "2026-12-03T13:00:00Z" }] };
    expect(titleAccess(e, ppv, now)).toBe("purchase");
    const later = new Date(new Date("2026-12-03T13:00:00Z").getTime() + RENTAL_HOURS * 3600_000 + 1);
    expect(titleAccess(e, ppv, later)).toBe("locked");
  });
  it("keeps a bought title forever", () => {
    const e = { ...NO_ENTITLEMENTS, purchases: [{ titleId: ppv.id, kind: "buy" as const, at: "2020-01-01T00:00:00Z" }] };
    expect(activePurchase(e, ppv.id, now)?.kind).toBe("buy");
  });
  it("lets the right plan watch without buying", () => {
    expect(titleAccess({ ...NO_ENTITLEMENTS, tvPlan: "premium" }, ppv, now)).toBe("plan");
  });
  it("gates premium tracks to Music Premium", () => {
    const premium = TRACKS.find((t) => t.premium)!;
    const free = TRACKS.find((t) => !t.premium)!;
    expect(trackAccess(NO_ENTITLEMENTS, free)).toBe(true);
    expect(trackAccess(NO_ENTITLEMENTS, premium)).toBe(false);
    expect(trackAccess({ ...NO_ENTITLEMENTS, musicPremium: true }, premium)).toBe(true);
  });
});

describe("70/30 on sales, tips and statements", () => {
  it("splits a €3.99 rental 70/30 without losing a cent", () => {
    expect(saleSplit(399)).toEqual({ creatorCents: 279, platformCents: 120 });
  });
  it("splits a €5 tip 70/30", () => {
    expect(saleSplit(500)).toEqual({ creatorCents: 350, platformCents: 150 });
  });
  it("builds a monthly statement per creator", () => {
    const s = buildStatement("c-ayo", "2026-12", [
      { creatorId: "c-ayo", source: "rental", grossCents: 399, at: "2026-12-01T10:00:00Z" },
      { creatorId: "c-ayo", source: "rental", grossCents: 399, at: "2026-12-02T10:00:00Z" },
      { creatorId: "c-ayo", source: "tip", grossCents: 1000, at: "2026-12-03T10:00:00Z" },
      { creatorId: "c-ayo", source: "purchase", grossCents: 999, at: "2026-11-30T23:59:59Z" },
      { creatorId: "c-lina", source: "tip", grossCents: 500, at: "2026-12-03T10:00:00Z" },
    ]);
    expect(s.grossCents).toBe(1798);
    expect(s.payoutCents).toBe(279 * 2 + 700);
    expect(s.payoutCents + s.platformCents).toBe(s.grossCents);
    expect(s.lines.find((l) => l.source === "rental")?.count).toBe(2);
  });
  it("only accepts tips from €1 to €100", () => {
    expect(isValidTip(500)).toBe(true);
    expect(isValidTip(50)).toBe(false);
    expect(isValidTip(10_001)).toBe(false);
    expect(isValidTip(2.5)).toBe(false);
  });
});

describe("music catalogue", () => {
  it("has consistent references", () => {
    for (const t of TRACKS) {
      expect(ALBUMS.some((a) => a.id === t.albumId)).toBe(true);
      expect(ARTISTS.some((a) => a.id === t.artistId)).toBe(true);
      expect(t.audioUrl.startsWith("https://")).toBe(true);
    }
    for (const p of PLAYLISTS) for (const id of p.trackIds) expect(getTrack(id)).toBeDefined();
  });
});

describe("publicTitle", () => {
  it("never carries video addresses to the browser", () => {
    for (const t of TITLES) {
      const json = JSON.stringify(publicTitle(t));
      expect(json).not.toContain(".m3u8");
      expect(json).not.toContain(".mp4");
    }
  });
});

import { FILM_SOUNDTRACKS } from "./soundtracks";
import { TRACKS as ALL_TRACKS } from "./music";
import { TITLES as ALL_TITLES } from "./catalog";
describe("film soundtracks", () => {
  it("only point at real titles and real tracks", () => {
    for (const s of FILM_SOUNDTRACKS) {
      expect(ALL_TITLES.some((t) => t.slug === s.titleSlug), s.titleSlug).toBe(true);
      for (const id of s.trackIds) expect(ALL_TRACKS.some((t) => t.id === id), `${s.titleSlug}: ${id}`).toBe(true);
    }
  });
});
