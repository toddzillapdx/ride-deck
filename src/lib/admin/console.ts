/** Pure logic for the admin console: who is in which state, typo help for email addresses, and the invitation email. No network here. */
import type { Service } from "../services";

// ---- what the console shows -----------------------------------------------------------------------------------------

export type RequestStatus = "new" | "invited" | "declined";
/** What a person says they use when they ask for an invite. "other" covers Apple Music and anything else (Apple is built but switched off). */
export const REQUEST_SERVICES = ["spotify", "amazon", "apple", "other"] as const;
export type RequestService = (typeof REQUEST_SERVICES)[number];
export const isRequestService = (v: unknown): v is RequestService => typeof v === "string" && (REQUEST_SERVICES as readonly string[]).includes(v);
export const REQUEST_SERVICE_LABEL: Record<RequestService, string> = { spotify: "Spotify", amazon: "Amazon Music", apple: "Apple Music", other: "Something else" };
export const MAX_SONG = 150;

export interface ConsoleRequest { email: string; note: string | null; status: RequestStatus; createdAt: string; suggestion: string | null; service: RequestService | null; favoriteSong: string | null }
/** A live ride the admin can send someone to in their invitation. */
/** One ride for the invitation menu. Versions on other music services are folded into it; `id` is one of them, and the link finds the right one per rider. */
export interface ConsoleRide { id: string; title: string; services: ("spotify" | "apple" | "amazon")[] }
/** On the invite list but no account yet (they have not signed in). */
export interface ConsoleInvite { email: string; note: string | null; createdAt: string; suggestion: string | null }
export interface ConsoleRider {
  id: string; email: string; joinedAt: string; lastSignInAt: string | null; lastRideAt: string | null; rideCount: number;
  service: Service | null; disabled: boolean; isAdmin: boolean; isYou: boolean;
}
export interface ConsoleLogEntry { at: string; admin: string; action: string; target: string; detail: string | null }
export interface ConsoleData {
  requests: ConsoleRequest[]; rides: ConsoleRide[]; invites: ConsoleInvite[]; riders: ConsoleRider[]; log: ConsoleLogEntry[];
  emailConfigured: boolean; ridersTruncated: boolean;
  counts: { newRequests: number; waiting: number; active: number; disabled: number };
}

/** Active = rode or signed in during the last 7 days. */
export const ACTIVE_DAYS = 7;
export function isActiveRider(r: Pick<ConsoleRider, "lastSignInAt" | "lastRideAt" | "disabled">, now = Date.now()): boolean {
  if (r.disabled) return false;
  const cutoff = now - ACTIVE_DAYS * 86400_000;
  return [r.lastRideAt, r.lastSignInAt].some((t) => !!t && Date.parse(t) >= cutoff);
}

export function countsOf(requests: ConsoleRequest[], invites: ConsoleInvite[], riders: ConsoleRider[], now = Date.now()) {
  return {
    newRequests: requests.filter((r) => r.status === "new").length,
    waiting: invites.length,
    active: riders.filter((r) => isActiveRider(r, now)).length,
    disabled: riders.filter((r) => r.disabled).length,
  };
}

// ---- typo help --------------------------------------------------------------------------------------------------------

const COMMON = ["gmail.com", "yahoo.com", "outlook.com", "hotmail.com", "icloud.com", "me.com", "aol.com", "proton.me", "protonmail.com", "live.com", "msn.com", "comcast.net"];

function distance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)] as number[]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

/**
 * "Did you mean gmail.com?": when the part after @ is one or two typos away from a well-known mail provider, say which. Returns the whole
 * corrected address, or null when it looks fine (or is a domain we know nothing about, such as a company address).
 */
export function suggestEmail(email: string): string | null {
  const m = email.trim().toLowerCase().match(/^([^\s@]+)@([^\s@]+)$/);
  if (!m) return null;
  const [, local, domain] = m;
  if (COMMON.includes(domain)) return null;
  let best: { d: string; score: number } | null = null;
  for (const c of COMMON) { // listed most common first, so a tie goes to the more common provider
    const dist = distance(domain, c);
    // short names need to be close (one slip), longer ones can be two slips off ("ail.com" is gmail.com with "gm" lost)
    const limit = c.length <= 8 ? 1 : 2;
    if (dist < 1 || dist > limit) continue;
    // letters lost from the start or the end of a provider name are the commonest slip, so they rank a little better
    const score = dist - (c.endsWith(domain) || c.startsWith(domain) ? 1 : 0);
    if (!best || score < best.score) best = { d: c, score };
  }
  return best ? `${local}@${best.d}` : null;
}

// ---- the invitation email -----------------------------------------------------------------------------------------------

/** The address invitation links point at: this deployment on a preview (so a test invite opens the preview, not production), else the real site. */
export const siteUrl = () => {
  const preview = process.env.VERCEL_ENV === "preview" && process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "";
  return (preview || process.env.NEXT_PUBLIC_SITE_URL || "https://ridedeck.app").replace(/\/+$/, "");
};

export interface InviteMessage { subject: string; text: string; html: string }

/** Signs the person in, then opens one ride. `rideId` is the full id ("pub-<uuid>"). */
export const rideInviteLink = (rideId: string, site = siteUrl()) => `${site}/login?next=${encodeURIComponent(`/ride/${rideId}`)}`;
export interface InviteRide { id: string; title: string }

/** What a new tester receives. Short, plain, says exactly what to do next. With a ride, the link signs them in and opens that ride. */
export function inviteMessage(site = siteUrl(), ride?: InviteRide | null): InviteMessage {
  const link = ride ? rideInviteLink(ride.id, site) : null;
  const subject = "You're in: welcome to the RideDeck beta";
  const intro = "RideDeck is a ride coach for your indoor bike. Each ride is timed to a playlist: you play the songs in your own music app, and RideDeck tells you what to do and when. RideDeck itself plays no music.";
  const gift = ride ? `I put a ride together for you: ${ride.title}.` : "";
  const steps = [
    `Open ${link ?? site} on your phone.`,
    "Enter this email address and tap the button to get an 8-digit code (no password). Type the code in.",
    ride ? "Choose your music service. RideDeck opens this ride's version for it." : "Choose your music service and pick a ride.",
    "Tap Start, then Open playlist. It opens in your music app. Don't press play yet.",
    "Come back to RideDeck. Tap Start ride and press play on the first song at the same moment.",
  ];
  const tips = [
    "Turn shuffle and crossfade off in your music app, so the songs play in order with no overlap.",
    "Use your headphones' play button: tap Start ride on your phone, then press play on your headphones. It keeps the music and the ride in step.",
    "In Safari, tap Share, then Add to Home Screen, so RideDeck opens full screen.",
  ];
  const ask = "This is a small beta, so I'd love to hear what works and what doesn't. Just reply to this email.";
  const text = [
    "You're in. Thanks for helping test RideDeck.", "", intro, "", ...(gift ? [gift, ""] : []),
    "To start:", ...steps.map((t, n) => `${n + 1}. ${t}`), "",
    "Tips:", ...tips.map((t, n) => `${n + 1}. ${t}`), "",
    ask, "", "Thanks,", "RideDeck",
  ].join("\n");
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  const stepHtml = steps.map((t, n) => `<li>${n === 0 ? `Open <a href="${esc(link ?? site)}">${esc(link ?? site)}</a> on your phone.` : esc(t)}</li>`).join("");
  const html = `<div style="font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;font-size:16px;line-height:1.5;color:#10222a;max-width:520px">`
    + `<p><b>You're in.</b> Thanks for helping test RideDeck.</p>`
    + `<p>${esc(intro)}</p>`
    + (ride ? `<p>I put a ride together for you: <b>${esc(ride.title)}</b>.</p>` : "")
    + `<p><b>To start:</b></p><ol>${stepHtml}</ol>`
    + `<p><b>Tips:</b></p><ol>${tips.map((t) => `<li>${esc(t)}</li>`).join("")}</ol>`
    + `<p>${esc(ask)}</p><p>Thanks,<br>RideDeck</p></div>`;
  return { subject, text, html };
}

/** A mail link that opens the person's own mail app with the invitation filled in: the fallback when automatic email is not set up. */
export const inviteMailto = (to: string, site = siteUrl(), ride?: InviteRide | null) => {
  const m = inviteMessage(site, ride);
  return `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(m.subject)}&body=${encodeURIComponent(m.text)}`;
};
