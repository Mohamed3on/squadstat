import { revalidateTag } from "next/cache";
import { after, NextRequest, NextResponse } from "next/server";
import { leagueTag, managerTag, nationalTeamTag, nemesisTag } from "@/lib/cache-tags";
import { refreshSource, type RefreshOutcome, type Source } from "@/lib/copies";
import { purgePages } from "@/lib/page-cache";
import { startDataWorkflow } from "@/lib/data-workflow";
import { formAnalysisSource } from "@/lib/form-analysis";
import { injuredSource } from "@/lib/injured";
import { LEAGUES } from "@/lib/leagues";
import { getNationalTeams } from "@/lib/national-teams";
import { refreshPlayer } from "@/lib/refresh-player";
import { squadProfitSource } from "@/lib/squad-profit";
import { teamFormSource } from "@/lib/team-form";
import { topTransfersSource } from "@/lib/top-transfers";
import { compSources } from "@/lib/uefa/fetch";
import { COMPETITION_LIST, compHref } from "@/lib/uefa/types";

/** A page's refresh plan (CONTEXT.md): the sources the header's refresh button re-scrapes
 *  there; what it refreshes of the club, nation or player the page is about (a club's or
 *  nation's on-demand scrapes, a player's row of published data); and whether it also starts
 *  the data workflow, for pages showing published data it can't refresh itself. */
type Plan = {
  sources?: Source<unknown>[];
  own?: "club" | "nation" | "league" | "player";
  workflow?: boolean;
};

const TABLES = [teamFormSource, formAnalysisSource];
const LEAGUE_PHASE = COMPETITION_LIST.filter((c) => c.format === "league").flatMap(compSources);
const NATIONS_LEAGUE = COMPETITION_LIST.filter((c) => c.format === "groups").flatMap(compSources);

/** Every page, keyed by route with its dynamic segment written [id]. A page missing here
 *  only re-renders, and its refresh logs a warning. */
const PAGES: Record<string, Plan> = {
  "/": { sources: [...TABLES, injuredSource], workflow: true },
  ...Object.fromEntries(
    LEAGUES.map((l) => [
      `/leagues/${l.slug}`,
      { sources: [...TABLES, injuredSource], workflow: true },
    ]),
  ),
  // Any other league's page is its own on-demand scrape, keyed by its code.
  "/leagues/[id]": { own: "league", workflow: true },
  "/form": { sources: TABLES },
  "/expected-position": { sources: TABLES },
  "/injured": { sources: [injuredSource] },
  "/players": { sources: [injuredSource], workflow: true },
  "/value-analysis": { sources: [injuredSource], workflow: true },
  // Both price each deal at today's value, from the committed player data.
  "/fee-vs-value": { sources: [topTransfersSource], workflow: true },
  "/club-transfers": { sources: [topTransfersSource], workflow: true },
  "/squad-profit": { sources: [squadProfitSource] },
  "/biggest-movers": { workflow: true },
  "/squad-values": { workflow: true },
  "/national-teams": { workflow: true },
  // A Nations League page takes its values from the national-team data, as /national-teams
  // does, so its refresh also starts that data's workflow.
  ...Object.fromEntries(
    COMPETITION_LIST.map((c) => [
      compHref(c),
      { sources: compSources(c), workflow: c.format === "groups" },
    ]),
  ),
  // A nation's page carries its Nations League badge; a club's page carries its competition
  // badge, which reads both league-phase competitions.
  "/national-teams/[id]": {
    sources: NATIONS_LEAGUE,
    own: "nation",
    workflow: true,
  },
  "/teams/[id]": {
    sources: [...TABLES, injuredSource, topTransfersSource, ...LEAGUE_PHASE],
    own: "club",
    workflow: true,
  },
  // Their own row is all a player's page refreshes: re-scraping the injury list and top
  // transfers for its two badges took longer than the player, and the scheduled refresh keeps
  // both within the hour.
  "/players/[id]": { own: "player" },
  // The World Cup pages show a frozen tournament snapshot; the other two are static.
  "/wc": {},
  "/wc-live": {},
  "/wc-schedule": {},
  "/discover": {},
  "/how-it-works": {},
};

/** A refresh expires its page's on-demand scrapes at once, so the next render re-scrapes them
 *  ("max" would serve the old scrape once more while re-scraping behind it). */
const EXPIRE_NOW = { expire: 0 };

/** How long the button waits on its scrapes. A slower one still lands, after the response. */
const BUDGET_MS = 20_000;

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const path: string = typeof body?.path === "string" ? body.path : "";
  const id = path.slice(path.lastIndexOf("/") + 1);
  const plan = PAGES[path] ?? PAGES[path.replace(/[^/]+$/, "[id]")];
  if (!plan) {
    console.warn(`[refresh] no refresh plan for "${path}", so it only re-renders`);
    return NextResponse.json({ stale: [] });
  }

  if (plan.own === "club") {
    revalidateTag(managerTag(id), EXPIRE_NOW);
    revalidateTag(nemesisTag(id), EXPIRE_NOW);
  }
  if (plan.own === "league") revalidateTag(leagueTag(id.toUpperCase()), EXPIRE_NOW);
  if (plan.own === "nation") {
    const nation = (await getNationalTeams()).bySlug.get(id);
    if (nation) {
      revalidateTag(nationalTeamTag(nation.id), EXPIRE_NOW);
      revalidateTag(managerTag(nation.id), EXPIRE_NOW);
    }
  }

  // A copy shows on every page; a player's row is refreshed for their own page, and the
  // lists showing it catch up when their cached pages expire or the data workflow publishes.
  const jobs: {
    label: string;
    run: Promise<RefreshOutcome>;
    everywhere: boolean;
  }[] = [
    ...(plan.sources ?? []).map((s) => ({
      label: s.label,
      run: refreshSource(s),
      everywhere: true,
    })),
    ...(plan.own === "player"
      ? [{ label: "player's stats", run: refreshPlayer(id), everywhere: false }]
      : []),
  ];
  const workflow =
    plan.workflow &&
    startDataWorkflow().catch((error) =>
      console.error("[refresh] data workflow not started:", error),
    );
  after(Promise.all([...jobs.map((j) => j.run), workflow]));

  /** Drops the cached pages showing what changed: every page for a copy, else this one. */
  const purge = async (landed: (i: number) => boolean, reason: string, pageChanged = false) => {
    const done = jobs.filter((_, i) => landed(i));
    if (done.some((j) => j.everywhere)) await purgePages(reason);
    else if (pageChanged || done.length > 0) await purgePages(reason, path);
  };

  const budget = new Promise<"pending">((resolve) => setTimeout(resolve, BUDGET_MS, "pending"));
  const outcomes = await Promise.all(jobs.map((j) => Promise.race([j.run, budget])));
  // A club's, nation's or league's on-demand scrapes, cleared above, show on its page only.
  const clearedOwn = plan.own === "club" || plan.own === "nation" || plan.own === "league";
  await purge((i) => outcomes[i] === "refreshed", `refresh of ${path}`, clearedOwn);
  // A refresh that outlasts the budget lands after the response, and purges then.
  if (outcomes.includes("pending")) {
    after(
      Promise.all(jobs.map((j) => j.run)).then((late) =>
        purge(
          (i) => late[i] === "refreshed" && outcomes[i] === "pending",
          `late refresh of ${path}`,
        ),
      ),
    );
  }
  const stale = jobs
    .filter((_, i) => outcomes[i] === "failed" || outcomes[i] === "pending")
    .map((j) => j.label);
  return NextResponse.json({ stale, workflow: Boolean(plan.workflow) });
}
