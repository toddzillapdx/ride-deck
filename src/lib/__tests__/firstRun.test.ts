import { afterEach, describe, expect, it, vi } from "vitest";
import { GUIDE_KEY, GUIDE_STEPS, hasSeenGuide, markGuideSeen, shouldAutoShow } from "../firstRun";

afterEach(() => vi.unstubAllGlobals());

describe("who sees the first-run guide on its own", () => {
  it("only a rider who has not seen it", () => {
    expect(shouldAutoShow(false, false)).toBe(true);
    expect(shouldAutoShow(true, false)).toBe(false);
  });
  it("never the admin, and nobody until we know who they are", () => {
    expect(shouldAutoShow(false, true)).toBe(false);
    expect(shouldAutoShow(false, null)).toBe(false);
  });
});

describe("the steps", () => {
  it("run in the order a rider does things: pick, open the playlist, start both together, follow", () => {
    expect(GUIDE_STEPS.map((s) => s.title)).toEqual(["Pick a ride", "Open the playlist", "Start both together", "Follow the screen"]);
    for (const s of GUIDE_STEPS) { expect(s.body.length).toBeGreaterThan(20); expect(s.body.length).toBeLessThan(220); }
  });
  it("tell people to keep shuffle off, since rides are timed to the songs in order", () => {
    expect(GUIDE_STEPS.some((s) => /shuffle off/i.test(s.tip ?? ""))).toBe(true);
  });
});

describe("remembering that it was seen", () => {
  it("is stored once and read back", () => {
    const store = new Map<string, string>();
    vi.stubGlobal("localStorage", { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) });
    expect(hasSeenGuide()).toBe(false);
    markGuideSeen();
    expect(store.get(GUIDE_KEY)).toBe("1");
    expect(hasSeenGuide()).toBe(true);
  });
  it("never throws when storage is blocked (it just shows again next time)", () => {
    vi.stubGlobal("localStorage", { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); } });
    expect(hasSeenGuide()).toBe(false);
    expect(() => markGuideSeen()).not.toThrow();
  });
});
