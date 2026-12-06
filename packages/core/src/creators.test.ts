import { describe, expect, it } from "vitest";
import { DEMO_APPLICATIONS, actionsFor, applyAction, applicationCounts, checklistFor, verificationProgress } from "./creators";

const base = { kind: "artist" as const, checks: {} };

describe("creator verification", () => {
  it("lists the right checks per kind", () => {
    expect(checklistFor(base).map((c) => c.id)).toContain("sacem");
    expect(checklistFor({ kind: "filmmaker", checks: {} }).map((c) => c.id)).toContain("chain_of_title");
  });

  it("only verifies when every required check is done", () => {
    const partial = { ...base, status: "in_review" as const, checks: { identity: true, profile: true } };
    const r = applyAction(partial, "verify");
    expect(r.ok).toBe(false);
    const full = { ...partial, checks: { identity: true, profile: true, rights: true, sample: true, payouts: true, tax: true, sanctions: true } };
    expect(verificationProgress(full).canVerify).toBe(true);
    expect(applyAction(full, "verify")).toEqual({ ok: true, status: "verified" });
  });

  it("optional checks don't block verification but count in progress", () => {
    const full = { ...base, checks: { identity: true, profile: true, rights: true, sample: true, payouts: true, tax: true, sanctions: true } };
    const p = verificationProgress(full);
    expect(p.canVerify).toBe(true);
    expect(p.percent).toBeLessThan(100);
  });

  it("refuses actions that don't fit the status", () => {
    expect(actionsFor("verified")).toEqual(["suspend"]);
    expect(applyAction({ ...base, status: "verified" }, "reject").ok).toBe(false);
    expect(applyAction({ ...base, status: "pending" }, "start_review")).toEqual({ ok: true, status: "in_review" });
  });

  it("counts demo applications", () => {
    const c = applicationCounts(DEMO_APPLICATIONS);
    expect(c.artists + c.filmmakers).toBe(DEMO_APPLICATIONS.length);
    expect(c.toReview).toBeGreaterThan(0);
  });
});
