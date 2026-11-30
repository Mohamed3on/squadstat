import type { InjuryMap, MinutesValuePlayer } from "@/app/types";

/**
 * Dev-only worst-case data for the player rows (`/players?data=worst`,
 * `/dev/break-ui?data=worst`). Every value is one Transfermarkt really produces
 * or a season's realistic ceiling; production never reads the param.
 */
export const DEV_DATA_MODES = ["demo", "worst", "empty", "one", "huge"] as const;
export type DevDataMode = (typeof DEV_DATA_MODES)[number];

export function devDataMode(value: string | string[] | undefined): DevDataMode | null {
  if (process.env.NODE_ENV !== "development") return null;
  return DEV_DATA_MODES.includes(value as DevDataMode) ? (value as DevDataMode) : null;
}

// Spread across the first rows, as real data mixes them.
const WORST: Partial<MinutesValuePlayer>[] = [
  {
    // Longest name in the pool, longest club, a changed position, both badges,
    // the longest nationality, and end-of-season figures with every column on.
    name: "Pierre-Emerick Aubameyang",
    club: "Mönchengladbach",
    position: "Attacking Midfield",
    playedPosition: "Centre-Forward",
    nationality: "Central African Republic",
    league: "Jupiler Pro League",
    age: 36,
    isOnLoan: true,
    marketValueDisplay: "€12.5M",
    minutes: 5382,
    totalMatches: 58,
    goals: 41,
    assists: 15,
    penaltyGoals: 12,
    penaltyMisses: 2,
    intlCareerCaps: 208,
    contractExpiry: "30/06/2034",
  },
  {
    // Shortest name, youngest, a cheap value, and nothing played yet.
    name: "Gavi",
    age: 16,
    marketValueDisplay: "€800k",
    minutes: 0,
    totalMatches: 0,
    goals: 0,
    assists: 0,
    penaltyGoals: 0,
    penaltyMisses: 0,
    intlCareerCaps: 0,
    recentForm: [],
  },
  {
    // A headshot that 404s.
    name: "Sergej Milinković-Savić",
    imageUrl: "https://img.a.transfermarkt.technology/portrait/header/0-404.jpg",
    marketValueDisplay: "€220M",
    isNewSigning: true,
  },
  {
    // Exactly one of everything.
    name: "Trent Alexander-Arnold",
    minutes: 1,
    totalMatches: 1,
    goals: 1,
    assists: 0,
    penaltyGoals: 1,
    penaltyMisses: 0,
    intlCareerCaps: 1,
  },
];

export function applyDevData(
  players: MinutesValuePlayer[],
  injuryMap: InjuryMap,
  mode: DevDataMode | null,
): { players: MinutesValuePlayer[]; injuryMap: InjuryMap } {
  if (!mode || mode === "demo") return { players, injuryMap };
  if (mode === "empty") return { players: [], injuryMap };
  if (mode === "one") return { players: players.slice(0, 1), injuryMap };
  if (mode === "huge") {
    const huge = Array.from({ length: 3 }, (_, n) =>
      players.map((p) => ({ ...p, playerId: `${p.playerId}-${n}` })),
    ).flat();
    return { players: huge, injuryMap };
  }
  const worst = players.map((p, i) => (WORST[i] ? { ...p, ...WORST[i] } : p));
  return {
    players: worst,
    injuryMap: {
      ...injuryMap,
      [worst[0].playerId]: {
        injury: "Cruciate ligament rupture",
        injurySince: "2026-09-14",
        returnDate: "2027-03-01",
      },
    },
  };
}
