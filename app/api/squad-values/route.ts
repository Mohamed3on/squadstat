import { NextResponse } from "next/server";
import type { NationalTeamValueResult, SquadValueResult, TeamFormEntry } from "@/app/types";
import { readData } from "@/lib/data";
import { getAnalysis } from "@/lib/form-analysis";
import { splitPerformers } from "@/lib/performers";
import { getTeamFormData } from "@/lib/team-form";
import { getCompClubs, getCompSeason } from "@/lib/uefa/fetch";
import { buildModel, gapOf } from "@/lib/uefa/model";
import { COMPETITIONS } from "@/lib/uefa/types";

/** Each Champions League and Europa League club's roster entry and gap, as those pages
 *  measure it; none for a competition whose data can't be read. */
const leaguePhases = () =>
  Promise.all(
    [COMPETITIONS.CL, COMPETITIONS.EL].map(async (comp) => {
      try {
        const [roster, season] = await Promise.all([
          getCompClubs(comp.code),
          getCompSeason(comp.code),
        ]);
        const { rows, complete } = buildModel(roster, season);
        return { comp, roster, rows, complete };
      } catch {
        return null;
      }
    }),
  );

/** Every club and national team SquadStat has a squad value for, in euros: the hundred
 *  richest squads, every club of the top five leagues (their tables, which reach past the
 *  hundred), every Champions League and Europa League club, and the national teams. Sofa
 *  ranks the live matches it lists by them. A club's `standouts` count its appearances:
 *  each lead it holds on /form (a best or worst figure over one window), and one more as
 *  its league's biggest over- or underperformer on /expected-position. Its `form` is "top"
 *  or "bottom" when /form lists it, and its `gap` the points above (or below) its
 *  `league`'s table as its value predicts (every top-five-league club off its predicted
 *  points); `cupGap` is the same in its `cup`'s league phase (the Champions League or
 *  Europa League page's measure: points while it runs, places once it has settled). */
export async function GET() {
  const [{ clubs: top }, { teams }, { allTeams }, form, phases] = await Promise.all([
    readData<SquadValueResult>("squad-values.json"),
    readData<NationalTeamValueResult>("national-team-values.json"),
    getTeamFormData(),
    getAnalysis(),
    leaguePhases(),
  ]);
  const standouts = new Map<string, number>();
  const add = (id: string, n: number) => standouts.set(id, (standouts.get(id) ?? 0) + n);
  for (const t of [...form.aggregatedTop, ...form.aggregatedBottom]) add(t.clubId, t.count);
  type Mark = {
    form?: "top" | "bottom";
    gap?: number;
    league?: string;
    cupGap?: number;
    cup?: string;
  };
  const marks = new Map<string, Mark>();
  const mark = (id: string, m: Mark) => marks.set(id, { ...marks.get(id), ...m });
  for (const t of form.aggregatedTop) mark(t.clubId, { form: "top" });
  for (const t of form.aggregatedBottom) mark(t.clubId, { form: "bottom" });
  for (const t of allTeams) if (t.deltaPts) mark(t.clubId, { gap: t.deltaPts, league: t.league });
  for (const p of phases) {
    for (const r of p?.rows ?? []) {
      const cupGap = gapOf(r, p!.complete);
      if (cupGap) mark(r.club.id, { cupGap, cup: p!.comp.name });
    }
  }
  const byLeague = Map.groupBy(allTeams, (t: TeamFormEntry) => t.league);
  for (const league of byLeague.values()) {
    const { overperformers, underperformers } = splitPerformers(league, 1);
    for (const t of [...overperformers, ...underperformers]) add(t.clubId, 1);
  }

  const clubs = new Map(top.map((c) => [c.id, { name: c.name, value: c.totalValue }]));
  for (const t of allTeams) {
    if (!clubs.has(t.clubId)) clubs.set(t.clubId, { name: t.name, value: t.squadValue ?? 0 });
  }
  for (const c of phases.flatMap((p) => p?.roster ?? [])) {
    if (!clubs.has(c.id))
      clubs.set(c.id, { name: c.name, value: Math.round(c.squad * c.mv * 1e6) });
  }
  return NextResponse.json({
    clubs: [...clubs].map(([id, c]) => ({ ...c, standouts: standouts.get(id), ...marks.get(id) })),
    nations: teams.map((t) => ({ name: t.name, value: t.totalValue })),
  });
}
