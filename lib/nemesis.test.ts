import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as cheerio from "cheerio";
import { describe, expect, it } from "vitest";
import { type HeadToHead, NEMESIS_MIN_MATCHES, parseHeadToHead, pickNemesis } from "./nemesis";

// Lazio's head-to-head table sorted by meetings, page 1, captured 2026-12-13.
const lazio = parseHeadToHead(
  cheerio.load(
    readFileSync(
      fileURLToPath(new URL("./transfermarkt/__fixtures__/bilanz-lazio.html", import.meta.url)),
      "utf8",
    ),
  ),
);

const record = (clubId: string, r: Partial<HeadToHead>): HeadToHead => ({
  clubId,
  name: clubId,
  matches: 30,
  wins: 10,
  draws: 10,
  losses: 10,
  goalDiff: 0,
  ppg: 1.33,
  winRate: 33.3,
  ...r,
});

describe("parseHeadToHead", () => {
  it("reads each opponent's record from Lazio's side", () => {
    expect(lazio).toHaveLength(25);
    expect(lazio[0]).toEqual({
      clubId: "506",
      name: "Juventus",
      matches: 199,
      wins: 51,
      draws: 46,
      losses: 102,
      goalDiff: -119,
      ppg: 1,
      winRate: 25.6,
    });
  });
});

describe("pickNemesis", () => {
  it("names the opponent with the most votes", () => {
    const { nemeses, votes } = pickNemesis(lazio)!;
    expect(nemeses.map((n) => [n.record.name, n.won])).toEqual([
      ["Juventus", ["Most games", "Most losses", "Worst goal difference"]],
    ]);
    expect(votes[3].leaders.map((r) => r.name)).toEqual(["AC Milan"]);
  });

  it("names every opponent tied on the most votes, most meetings first", () => {
    const { nemeses } = pickNemesis([
      record("b", { goalDiff: -15, ppg: 0.9 }),
      record("a", { matches: 40, losses: 20 }),
      record("c", { winRate: 10 }),
    ])!;
    expect(nemeses.map((n) => n.record.clubId)).toEqual(["a", "b"]);
  });

  it("gives a vote to every opponent tied on its figure", () => {
    const { votes } = pickNemesis([record("a", { losses: 20 }), record("b", { losses: 20 })])!;
    expect(votes[1].leaders.map((r) => r.clubId)).toEqual(["a", "b"]);
  });

  it("ignores opponents met fewer than NEMESIS_MIN_MATCHES times", () => {
    const matches = NEMESIS_MIN_MATCHES - 1;
    expect(pickNemesis([record("a", { matches, losses: matches })])).toBeNull();
  });
});
