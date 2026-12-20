import { NextResponse } from "next/server";
import { failResponse, getSettings, isCuratedId, listPublished, requester, resolveForService } from "@/lib/db";

export const dynamic = "force-dynamic";

/** The published rides, for the library. Each carries the playlist link for this rider's music service (once they have chosen one). */
export async function GET(req: Request) {
  try {
    const { client } = await requester();
    const { service } = await getSettings(client);
    // With ?ride=pub-…, also say which version of that ride this rider's music service can use (the ride itself, a sibling, or none).
    const ride = new URL(req.url).searchParams.get("ride");
    const resolved = ride && service && isCuratedId(ride) ? await resolveForService(ride, service, client).catch(() => null) : null;
    return NextResponse.json({ rides: await listPublished(service, client), service, ...(resolved ? { resolved } : {}) });
  } catch (e) { return failResponse(e, { rides: [] }); }
}
