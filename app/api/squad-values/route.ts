import { NextResponse } from "next/server";
import type { NationalTeamValueResult, SquadValueResult, TeamFormEntry } from "@/app/types";
import { readData } from "@/lib/data";
import { getAnalysis } from "@/lib/form-analysis";
import { splitPerformers } from "@/lib/performers";
import { getTeamFormData } from "@/lib/team-form";

/** Every club and national team SquadStat has a squad value for, in euros: the hundred
 *  richest squads, every club of the top five leagues (their tables, which reach past the
 *  hundred) and the national teams. Sofa ranks the live matches it lists by them. A club
 *  is a `standout` when it's on /form (best or worst recent form) or is its league's
 *  biggest over- or underperformer on /expected-position. */
export async function GET() {
  const [{ clubs: top }, { teams }, { allTeams }, form] = await Promise.all([
    readData<SquadValueResult>("squad-values.json"),
    readData<NationalTeamValueResult>("national-team-values.json"),
    getTeamFormData(),
    getAnalysis(),
  ]);
  const standouts = new Set([...form.aggregatedTop, ...form.aggregatedBottom].map((t) => t.clubId));
  const byLeague = Map.groupBy(allTeams, (t: TeamFormEntry) => t.league);
  for (const league of byLeague.values()) {
    const { overperformers, underperformers } = splitPerformers(league, 1);
    for (const t of [...overperformers, ...underperformers]) standouts.add(t.clubId);
  }

  const clubs = new Map(top.map((c) => [c.id, { name: c.name, value: c.totalValue }]));
  for (const t of allTeams) {
    if (t.squadValue && !clubs.has(t.clubId))
      clubs.set(t.clubId, { name: t.name, value: t.squadValue });
  }
  return NextResponse.json({
    clubs: [...clubs].map(([id, c]) => (standouts.has(id) ? { ...c, standout: true } : c)),
    nations: teams.map((t) => ({ name: t.name, value: t.totalValue })),
  });
}
