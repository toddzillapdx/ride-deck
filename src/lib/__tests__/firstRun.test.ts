import { afterEach, describe, expect, it, vi } from "vitest";
import { GUIDE_KEY, GUIDE_STEPS, guideForced, hasSeenGuide, markGuideSeen, shouldAutoShow } from "../firstRun";

afterEach(() => vi.unstubAllGlobals());

describe("who sees the first-run guide on its own", () => {
  it("anyone who has not seen it in this browser, the admin included", () => {
    expect(shouldAutoShow(false)).toBe(true);
    expect(shouldAutoShow(true)).toBe(false);
  });
  it("?guide=1 shows it again even after it was seen", () => {
    expect(guideForced("?guide=1")).toBe(true);
    expect(guideForced("?ride=pub-x&guide=1")).toBe(true);
    expect(guideForced("")).toBe(false);
    expect(guideForced("?guide=0")).toBe(false);
    expect(shouldAutoShow(true, true)).toBe(true);
  });
});

describe("the steps", () => {
  it("run in the order a rider does things: pick, open the playlist, start both together, follow", () => {
    expect(GUIDE_STEPS.map((s) => s.title)).toEqual(["Pick a ride", "Open the playlist", "Start both together", "Follow the screen"]);
    for (const s of GUIDE_STEPS) { expect(s.body.length).toBeGreaterThan(20); expect(s.body.length).toBeLessThan(220); }
  });
  it("tell people to keep shuffle off, since rides are timed to the songs in order", () => {
    expect(GUIDE_STEPS.some((s) => /shuffle and crossfade off/i.test(s.tip ?? ""))).toBe(true);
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

describe("the seen-flag is per account", () => {
  it("someone else having seen the guide in this browser does not hide it", () => {
    const store = new Map<string, string>();
    vi.stubGlobal("localStorage", { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) });
    markGuideSeen("admin-id");
    expect(hasSeenGuide("admin-id")).toBe(true);
    expect(hasSeenGuide("rider-id")).toBe(false);
    vi.unstubAllGlobals();
  });
});
