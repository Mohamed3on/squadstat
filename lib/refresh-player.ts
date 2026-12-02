import type { MinutesValuePlayer } from "@/app/types";
import { resolveClubTypes } from "@/lib/alpha-clubs";
import { MIN_AGE, type RefreshOutcome } from "@/lib/copies";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { readData, updateData } from "@/lib/data";
import { refreshing } from "@/lib/fetch";
import { fetchPlayerMinutesRaw } from "@/lib/fetch-player-minutes";
import { reaggregatePlayerStats, type ClubTypes } from "@/lib/player-aggregation";
import { MINUTES_DROP_TOLERANCE } from "@/lib/minutes-regression";
import { findTargetPlayer } from "@/lib/player-detail";
import { applyPlayerStats, nameOpponents, type ClubMap } from "@/lib/player-row";

declare global {
  interface CloudflareEnv {
    PLAYER_REFRESHES?: { limit(options: { key: string }): Promise<{ success: boolean }> };
  }
}

/** Whether another player's refresh fits the budget wrangler.jsonc sets (none under Node). */
async function withinBudget(): Promise<boolean> {
  const { env } = await getCloudflareContext({ async: true });
  return !env.PLAYER_REFRESHES || (await env.PLAYER_REFRESHES.limit({ key: "all" })).success;
}

/**
 * A player's refresh: re-fetches their stats (three Transfermarkt requests) and writes them
 * into their published row, the smallest slice that brings their page up to date, in seconds
 * rather than the data workflow's half hour. Their rankings set them against the rest of the
 * pool as the data workflow last published it. The workflow keeps the newer row
 * (scripts/keep-refreshed-players.ts).
 */
export async function refreshPlayer(slug: string): Promise<RefreshOutcome> {
  const [players, season, clubTypes, clubs, mvPool] = await Promise.all([
    readData<MinutesValuePlayer[]>("minutes-value.json"),
    readData<string>("season.txt"),
    readData<ClubTypes>("club-types.json"),
    readData<ClubMap>("clubs.json"),
    readData<MinutesValuePlayer[]>("player-pool-mv.json"),
  ]);
  // A player outside the pool has no row: their page shows none of these stats.
  const row = findTargetPlayer(players, slug);
  if (!row || (row.fetchedAt && Date.now() - row.fetchedAt < MIN_AGE * 1000)) return "fresh";

  const id = row.playerId;
  try {
    if (!(await withinBudget())) throw new Error("over the player refreshes' budget");
    const types = { ...clubTypes };
    const fetched = await refreshing.run(true, () => fetchPlayerMinutesRaw(id, types));
    await resolveClubTypes(fetched.rawGames ?? [], types);
    const stats = reaggregatePlayerStats(fetched, types, Number(season));
    const fetchedAt = Date.now();
    const written = await updateData<MinutesValuePlayer[]>("minutes-value.json", (current) => {
      const p = current.find((candidate) => candidate.playerId === id);
      if (!p) return null;
      // The data workflow's regression gate, for one row: minutes lost read as a partial answer.
      if (p.minutes - stats.minutes > MINUTES_DROP_TOLERANCE) {
        throw new Error(`minutes fell from ${p.minutes} to ${stats.minutes}`);
      }
      applyPlayerStats(p, stats, fetchedAt);
      // As the data workflow counts them: a scorer-pool player's goals are top-flight ones.
      if (!mvPool.some((candidate) => candidate.playerId === id) && stats.rawGames?.length) {
        p.goals = stats.topFlightGoals;
      }
      nameOpponents(p, clubs);
      return current;
    });
    if (!written) return "fresh";
    // The stamp keys the caches over the players (lib/data-version.ts).
    await updateData("updated-at.txt", () => new Date(fetchedAt).toISOString());
    return "refreshed";
  } catch (error) {
    console.error(`[refresh] player ${id} not refreshed, their row stays:`, error);
    return "failed";
  }
}
