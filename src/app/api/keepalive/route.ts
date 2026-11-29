import { NextResponse } from "next/server";
import { db, dbConfigured } from "@/lib/db";

export const dynamic = "force-dynamic";

/**
 * A once-a-day ping (see vercel.json) that makes one tiny read, so the database never sits idle long enough to be paused.
 * Open to anyone, reveals nothing: it answers only { ok: true } or { ok: false }.
 */
export async function GET() {
  if (!dbConfigured()) return NextResponse.json({ ok: false }, { status: 503 });
  try {
    const { error } = await db().from("invites").select("email").limit(1);
    if (error) throw new Error(error.message);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("keepalive failed:", (e as Error).message);
    return NextResponse.json({ ok: false }, { status: 503 });
  }
}
