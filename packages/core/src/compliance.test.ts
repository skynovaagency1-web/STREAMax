import { describe, expect, it } from "vitest";
import { ratingAllowed, validateSacem, validateUpload, validateTakedown, isAgeRating, isValidPin } from "./compliance";
import { TITLES } from "./catalog";

describe("age ratings", () => {
  it("parental limit lets equal or lower ratings through", () => {
    expect(ratingAllowed("12", "12")).toBe(true);
    expect(ratingAllowed("TP", "10")).toBe(true);
    expect(ratingAllowed("16", "12")).toBe(false);
    expect(ratingAllowed("18", null)).toBe(true);
  });
  it("every catalogue title has a French rating", () => {
    for (const t of TITLES) expect(isAgeRating(t.rating)).toBe(true);
  });
  it("PIN is 4 digits", () => {
    expect(isValidPin("1234")).toBe(true);
    expect(isValidPin("12a4")).toBe(false);
    expect(isValidPin(1234)).toBe(false);
  });
});

describe("uploads", () => {
  const ok = { kind: "film" as const, title: "Mon film", rightsConfirmed: true, licenceAccepted: true, rating: "12" as const };
  it("accepts a complete declaration", () => expect(validateUpload(ok)).toEqual([]));
  it("needs rights, licence and a rating for video", () => {
    const e = validateUpload({ ...ok, rightsConfirmed: false, licenceAccepted: false, rating: undefined });
    expect(e).toHaveLength(3);
  });
  it("music does not need a rating but checks SACEM", () => {
    expect(validateUpload({ ...ok, kind: "track", rating: undefined })).toEqual([]);
    expect(validateUpload({ ...ok, kind: "track", rating: undefined, sacem: { member: true, ipi: "12" } })).toHaveLength(1);
  });
  it("film licensing is music only, with a 10–50% composer share", () => {
    const track = { ...ok, kind: "track" as const, rating: undefined };
    expect(validateUpload({ ...track, filmSync: { allowed: true, composerBps: 2000 } })).toEqual([]);
    expect(validateUpload({ ...track, filmSync: { allowed: true, composerBps: 8000 } })).toHaveLength(1);
    expect(validateUpload({ ...ok, filmSync: { allowed: true, composerBps: 2000 } })).toHaveLength(1);
    expect(validateUpload({ ...track, filmSync: { allowed: false, composerBps: 0 } })).toEqual([]);
  });
  it("SACEM IPI is 9 to 11 digits, ISWC optional", () => {
    expect(validateSacem({ member: false })).toBeNull();
    expect(validateSacem({ member: true, ipi: "00123 456 789" })).toBeNull();
    expect(validateSacem({ member: true, ipi: "123456789", iswc: "T-034.524.680-1" })).toBeNull();
    expect(validateSacem({ member: true, ipi: "123456789", iswc: "nope" })).not.toBeNull();
  });
});

describe("takedown notices", () => {
  const n = { name: "Label SAS", email: "legal@label.fr", contentUrl: "https://music.davimaxx.com/album/x", work: "Album X (2024)", reason: "This album was uploaded without our permission.", goodFaith: true, accurate: true };
  it("accepts a complete notice", () => expect(validateTakedown(n)).toEqual([]));
  it("rejects missing statements and bad email", () => {
    expect(validateTakedown({ ...n, email: "x", goodFaith: false, accurate: false, reason: "short" })).toHaveLength(4);
  });
});
