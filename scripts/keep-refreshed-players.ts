/** Run by the data workflow just before it publishes data/minutes-value.json, with the
 *  bucket's current minutes-value.json and season.txt in <live-dir>. A player's page refreshes
 *  their row in the bucket (lib/refresh-player.ts), so a row there newer than this run's (whose
 *  cache can be 12 h old) replaces it. After a season flip none do: they were aggregated for
 *  the old season. */
import { readFile, writeFile } from "fs/promises";
import { join } from "path";
import type { MinutesValuePlayer } from "@/app/types";

const OUT_PATH = join(process.cwd(), "data", "minutes-value.json");

const liveDir = process.argv[2];
if (!liveDir) {
  console.error("usage: bun run scripts/keep-refreshed-players.ts <live-dir>");
  process.exit(2);
}

const read = (path: string) => readFile(path, "utf-8");
const [liveSeason, season] = await Promise.all([
  read(join(liveDir, "season.txt")),
  read(join(process.cwd(), "data", "season.txt")),
]);
if (liveSeason.trim() !== season.trim()) {
  console.log(`[keep-refreshed] season ${liveSeason.trim()} → ${season.trim()}: none kept`);
  process.exit(0);
}

const liveRows: MinutesValuePlayer[] = JSON.parse(await read(join(liveDir, "minutes-value.json")));
const live = new Map(liveRows.map((p) => [p.playerId, p]));
let kept = 0;
const rows = (JSON.parse(await read(OUT_PATH)) as MinutesValuePlayer[]).map((p) => {
  const newer = live.get(p.playerId);
  if ((newer?.fetchedAt ?? 0) <= (p.fetchedAt ?? 0)) return p;
  kept++;
  return newer!;
});
if (kept > 0) await writeFile(OUT_PATH, JSON.stringify(rows));
console.log(`[keep-refreshed] kept ${kept} players' newer rows from the bucket`);
