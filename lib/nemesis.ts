import { cache } from "react";
import { unstable_cache } from "next/cache";
import * as cheerio from "cheerio";
import { nemesisTag } from "./cache-tags";
import { BASE_URL } from "./constants";
import { fetchPage } from "./fetch";

/** Fewer meetings than this and a record is noise. At 20, a handful of old games could take a
 *  rate vote (Oldham Athletic, Arsenal's lowest win rate); above 30, smaller clubs run out of
 *  opponents to vote on (Brentford keeps 19 at 30, 4 at 40). */
export const NEMESIS_MIN_MATCHES = 30;

/** A club's all-time record against one opponent, from that club's side. */
export interface HeadToHead {
  clubId: string;
  name: string;
  matches: number;
  wins: number;
  draws: number;
  losses: number;
  goalDiff: number;
  ppg: number;
  /** Percent of meetings won, 0–100. */
  winRate: number;
}

/** The five votes. Each goes to the opponent with the club's worst figure on it, every
 *  opponent tied on that figure included. */
export const NEMESIS_VOTES: {
  label: string;
  worst: (r: HeadToHead) => number;
  figure: (r: HeadToHead) => string;
}[] = [
  { label: "Most games", worst: (r) => r.matches, figure: (r) => `${r.matches}` },
  { label: "Most losses", worst: (r) => r.losses, figure: (r) => `${r.losses}` },
  {
    label: "Worst goal difference",
    worst: (r) => -r.goalDiff,
    figure: (r) => (r.goalDiff > 0 ? `+${r.goalDiff}` : `${r.goalDiff}`),
  },
  { label: "Fewest points per game", worst: (r) => -r.ppg, figure: (r) => r.ppg.toFixed(2) },
  { label: "Lowest win rate", worst: (r) => -r.winRate, figure: (r) => `${r.winRate.toFixed(1)}%` },
];

export interface NemesisResult {
  /** Every opponent tied on the most votes, most meetings first. */
  nemeses: { record: HeadToHead; won: string[] }[];
  votes: { label: string; figure: string; leaders: HeadToHead[] }[];
  /** How many opponents were met often enough to vote on. */
  opponents: number;
}

export function pickNemesis(records: HeadToHead[]): NemesisResult | null {
  const pool = records.filter((r) => r.matches >= NEMESIS_MIN_MATCHES);
  if (pool.length === 0) return null;

  const won = new Map<HeadToHead, string[]>();
  const votes = NEMESIS_VOTES.map(({ label, worst, figure }) => {
    const top = Math.max(...pool.map(worst));
    const leaders = pool.filter((r) => worst(r) === top);
    for (const r of leaders) won.set(r, [...(won.get(r) ?? []), label]);
    return { label, figure: figure(leaders[0]), leaders };
  });

  const most = Math.max(...[...won.values()].map((w) => w.length));
  const nemeses = [...won]
    .filter(([, w]) => w.length === most)
    .map(([record, w]) => ({ record, won: w }))
    .sort((a, b) => b.record.matches - a.record.matches);
  return { nemeses, votes, opponents: pool.length };
}

/** The club's head-to-head table on Transfermarkt: every opponent, all-time, all competitions. */
export const headToHeadUrl = (clubId: string) =>
  `${BASE_URL}/x/bilanz/verein/${clubId}/saison_id//wettbewerb_id//datum_von/0000-00-00/datum_bis/0000-00-00/land_id/0/group/1/day/0/clubs_in_comp_id//plus/1`;

export function parseHeadToHead($: cheerio.CheerioAPI): HeadToHead[] {
  const num = (td: cheerio.Cheerio<any>) => parseFloat(td.text().replace("%", "").trim()) || 0;
  return $("table.items > tbody > tr")
    .toArray()
    .flatMap((tr) => {
      const td = $(tr).children("td");
      const clubId = $(td[2])
        .find("a")
        .attr("href")
        ?.match(/gegner_id\/(\d+)/)?.[1];
      if (td.length < 11 || !clubId) return [];
      return [
        {
          clubId,
          name: $(td[0]).find(".hauptlink a").text().trim(),
          matches: num($(td[2])),
          wins: num($(td[3])),
          draws: num($(td[4])),
          losses: num($(td[5])),
          goalDiff: num($(td[7])),
          ppg: num($(td[9])),
          winRate: num($(td[10])),
        },
      ];
    });
}

/** Pages of the table sorted by meetings, read until they drop below the minimum. */
const scrapeHeadToHead = (clubId: string) =>
  unstable_cache(
    async () => {
      const records: HeadToHead[] = [];
      for (let page = 1; page <= 10; page++) {
        const $ = cheerio.load(
          await fetchPage(`${headToHeadUrl(clubId)}/sort/spiele.desc/page/${page}`),
        );
        const rows = parseHeadToHead($);
        // Throw rather than cache an empty scrape for a day.
        if (page === 1 && rows.length === 0) throw new Error(`No head-to-heads for ${clubId}`);
        records.push(...rows.filter((r) => r.matches >= NEMESIS_MIN_MATCHES));
        if (rows.length === 0 || rows.at(-1)!.matches < NEMESIS_MIN_MATCHES) break;
      }
      return records;
    },
    [`head-to-head-${clubId}`],
    // An all-time record moves by one match a week.
    { revalidate: 86_400, tags: [nemesisTag(clubId)] },
  )();

/** Per request, so the hero chip and the Recent Form panel share one scrape. */
export const getNemesis = cache(async (clubId: string) =>
  pickNemesis(await scrapeHeadToHead(clubId)),
);
