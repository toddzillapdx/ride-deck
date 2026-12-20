/** The first-run guide: what it says, and when it shows. Pure apart from the two small storage helpers (which never throw). */
export const GUIDE_KEY = "ridedeck-guide-seen";

export interface GuideStep { title: string; body: string; tip?: string; visual: "ride" | "playlist" | "both" | "follow" }

export const GUIDE_STEPS: GuideStep[] = [
  { title: "Pick a ride", body: "Every ride is built around a playlist and timed to its songs, so each change lands on a beat. Tap Start on any ride.", visual: "ride" },
  { title: "Open the playlist", body: "On the ride screen, tap Open playlist. It opens in your music app. Don't press play yet.", tip: "Turn shuffle and crossfade off, so the songs play in order with no overlap.", visual: "playlist" },
  { title: "Start both together", body: "Come back to RideDeck. Tap Start ride and press play on the first song at the same moment.", tip: "Songs and ride stay in step, because the ride is timed to the playlist.", visual: "both" },
  { title: "Follow the screen", body: "Big targets for cadence and effort, and a warning before every change. When the last song ends, you're done.", visual: "follow" },
];

/** Show it on its own to anyone who has not seen it in this browser (the admin too, so it can be tested). `?guide=1` forces it. */
export const shouldAutoShow = (seen: boolean, forced = false): boolean => forced || !seen;
export const guideForced = (search: string): boolean => new URLSearchParams(search).get("guide") === "1";

/** The seen-flag is kept per account, so a rider who signs in on a browser where someone else (the admin) already saw the guide still gets it. */
const keyFor = (account?: string | null) => (account ? `${GUIDE_KEY}:${account}` : GUIDE_KEY);
export function hasSeenGuide(account?: string | null): boolean {
  try { return localStorage.getItem(keyFor(account)) === "1"; } catch { return false; }
}
export function markGuideSeen(account?: string | null): void {
  try { localStorage.setItem(keyFor(account), "1"); } catch { /* private window: it will show again next time, which is harmless */ }
}
