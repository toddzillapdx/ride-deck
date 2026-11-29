import { beforeEach, describe, expect, it, vi } from "vitest";
import { FEEDBACK_EMAIL, feedbackMailto } from "../feedback";

const st = { configured: true, fail: false as string | false };
vi.mock("@/lib/db", () => ({
  dbConfigured: () => st.configured,
  db: () => ({ from: () => ({ select: () => ({ limit: async () => (st.fail ? { data: null, error: { message: st.fail } } : { data: [{ email: "secret@example.com" }], error: null }) }) }) }),
}));
beforeEach(() => { st.configured = true; st.fail = false; vi.spyOn(console, "error").mockImplementation(() => undefined); });

describe("feedback link", () => {
  it("opens a mail to the beta address with prompts filled in", () => {
    const m = feedbackMailto();
    expect(m.startsWith(`mailto:${FEEDBACK_EMAIL}?subject=`)).toBe(true);
    expect(decodeURIComponent(m)).toContain("What worked:");
  });
});

describe("GET /api/keepalive", () => {
  const ping = async () => (await import("../../app/api/keepalive/route")).GET();
  it("answers ok and reveals nothing from the database", async () => {
    const res = await ping();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  });
  it("says 503 when the database can't be reached, so a failing ping is visible", async () => {
    st.fail = "boom";
    expect((await ping()).status).toBe(503);
    st.configured = false;
    expect((await ping()).status).toBe(503);
  });
});

describe("the daily ping is scheduled", () => {
  it("vercel.json calls /api/keepalive once a day", async () => {
    const v = (await import("../../../vercel.json")).default as { crons?: { path: string; schedule: string }[] };
    expect(v.crons).toEqual([{ path: "/api/keepalive", schedule: expect.stringMatching(/^\d+ \d+ \* \* \*$/) }]);
  });
});
