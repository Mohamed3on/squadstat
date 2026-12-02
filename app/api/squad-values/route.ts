import { NextResponse } from "next/server";
import type { NationalTeamValueResult, SquadValueResult, TeamFormEntry } from "@/app/types";
import { readData } from "@/lib/data";
import { getAnalysis } from "@/lib/form-analysis";
import { splitPerformers } from "@/lib/performers";
import { getTeamFormData } from "@/lib/team-form";

/** Every club and national team SquadStat has a squad value for, in euros: the hundred
 *  richest squads, every club of the top five leagues (their tables, which reach past the
 *  hundred) and the national teams. Sofa ranks the live matches it lists by them. A club's
 *  `standouts` count its appearances: each lead it holds on /form (a best or worst figure
 *  over one window), and one more as its league's biggest over- or underperformer on
 *  /expected-position. Its `form` is "top" or "bottom" when /form lists it, and its `gap` the
 *  points above (or below) its `league`'s table as its value predicts, when /form badges that
 *  gap (the twenty biggest each way). */
export async function GET() {
  const [{ clubs: top }, { teams }, { allTeams }, form] = await Promise.all([
    readData<SquadValueResult>("squad-values.json"),
    readData<NationalTeamValueResult>("national-team-values.json"),
    getTeamFormData(),
    getAnalysis(),
  ]);
  const standouts = new Map<string, number>();
  const add = (id: string, n: number) => standouts.set(id, (standouts.get(id) ?? 0) + n);
  for (const t of [...form.aggregatedTop, ...form.aggregatedBottom]) add(t.clubId, t.count);
  type Mark = { form?: "top" | "bottom"; gap?: number; league?: string };
  const marks = new Map<string, Mark>();
  const mark = (id: string, m: Mark) => marks.set(id, { ...marks.get(id), ...m });
  for (const t of form.aggregatedTop) mark(t.clubId, { form: "top" });
  for (const t of form.aggregatedBottom) mark(t.clubId, { form: "bottom" });
  const { overperformers, underperformers } = splitPerformers(allTeams, 20);
  for (const t of [...overperformers, ...underperformers])
    mark(t.clubId, { gap: t.deltaPts, league: t.league });
  const byLeague = Map.groupBy(allTeams, (t: TeamFormEntry) => t.league);
  for (const league of byLeague.values()) {
    const { overperformers, underperformers } = splitPerformers(league, 1);
    for (const t of [...overperformers, ...underperformers]) add(t.clubId, 1);
  }

  const clubs = new Map(top.map((c) => [c.id, { name: c.name, value: c.totalValue }]));
  for (const t of allTeams) {
    if (!clubs.has(t.clubId)) clubs.set(t.clubId, { name: t.name, value: t.squadValue ?? 0 });
  }
  return NextResponse.json({
    clubs: [...clubs].map(([id, c]) => ({ ...c, standouts: standouts.get(id), ...marks.get(id) })),
    nations: teams.map((t) => ({ name: t.name, value: t.totalValue })),
  });
}
