/**
 * Dumps every RideDeck table (rides, history, songs, settings, published rides and their playlist links, invites and requests,
 * admins, the admin log and usage events) to a timestamped JSON file in /backup/ (gitignored: it holds your rides).
 * Supabase's free tier has no automatic backups, so run this before the cutover and now and then after.
 *
 *   npx tsx scripts/backup.ts --schema public
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { loadEnv, schemaArg, supabaseFor } from "./lib";

loadEnv();

async function dump(client: ReturnType<typeof supabaseFor>, table: string, order: string | string[]) {
  const rows: unknown[] = [];
  for (let from = 0; ; from += 1000) {
    let q = client.from(table).select("*");
    for (const o of Array.isArray(order) ? order : [order]) q = q.order(o);
    const { data, error } = await q.range(from, from + 999);
    if (error) throw new Error(`Reading ${table}: ${error.message}`);
    rows.push(...(data ?? []));
    if ((data ?? []).length < 1000) break;
  }
  return rows;
}

async function main() {
  const schema = schemaArg("env");
  const client = supabaseFor(schema);
  const out = {
    exportedAt: new Date().toISOString(), schema,
    rides: await dump(client, "rides", "id"), ride_logs: await dump(client, "ride_logs", "id"),
    songs: await dump(client, "songs", "key"), app_settings: await dump(client, "app_settings", "key"),
    curated_rides: await dump(client, "curated_rides", "id"), curated_playlists: await dump(client, "curated_playlists", ["ride_id", "service"]),
    invites: await dump(client, "invites", "email"), invite_requests: await dump(client, "invite_requests", "email"),
    admins: await dump(client, "admins", "email"), admin_log: await dump(client, "admin_log", "id"),
    ride_events: await dump(client, "ride_events", "id"), usage_events: await dump(client, "usage_events", "id"),
  };
  mkdirSync("backup", { recursive: true });
  const file = `backup/ridedeck-supabase-${schema}-${out.exportedAt.replace(/[:.]/g, "-")}.json`;
  writeFileSync(file, JSON.stringify(out, null, 2));
  const { exportedAt: _t, schema: _s, ...tables } = out;
  console.log(`Wrote ${file}:\n` + Object.entries(tables).map(([k, v]) => `  ${k}: ${(v as unknown[]).length}`).join("\n"));
}

main().catch((e) => { console.error(`\nFailed: ${(e as Error).message}`); process.exit(1); });
