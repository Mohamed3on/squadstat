import { NextResponse } from "next/server";
import type { NationalTeamValueResult, SquadValueResult } from "@/app/types";
import { readData } from "@/lib/data";
import { getTeamFormData } from "@/lib/team-form";

/** Every club and national team SquadStat has a squad value for, in euros: the hundred
 *  richest squads, every club of the top five leagues (their tables, which reach past the
 *  hundred) and the national teams. Sofa ranks the live matches it lists by them. */
export async function GET() {
  const [{ clubs: top }, { teams }, { allTeams }] = await Promise.all([
    readData<SquadValueResult>("squad-values.json"),
    readData<NationalTeamValueResult>("national-team-values.json"),
    getTeamFormData(),
  ]);
  const clubs = new Map(top.map((c) => [c.id, { name: c.name, value: c.totalValue }]));
  for (const t of allTeams) {
    if (t.squadValue && !clubs.has(t.clubId))
      clubs.set(t.clubId, { name: t.name, value: t.squadValue });
  }
  return NextResponse.json({
    clubs: [...clubs.values()],
    nations: teams.map((t) => ({ name: t.name, value: t.totalValue })),
  });
}
