import { notFound } from "next/navigation";
import { getMinutesValueData, slimForClient } from "@/lib/fetch-minutes-value";
import { applyDevData, devDataMode } from "@/lib/dev-break-ui";
import { DevDataToggle } from "@/components/DevDataToggle";
import { SquadTab } from "@/app/teams/[clubId]/SquadTab";

/** Dev-only harness: the league and team squad rows under worst-case data. */
export default async function BreakUiPage({
  searchParams,
}: {
  searchParams: Promise<{ data?: string }>;
}) {
  if (process.env.NODE_ENV !== "development") notFound();
  const mode = devDataMode((await searchParams).data);
  const { players } = applyDevData(await getMinutesValueData(), {}, mode);
  const squad = slimForClient(players, { trimRecentForm: true });

  return (
    <div className="mx-auto grid max-w-6xl gap-10 p-4 lg:grid-cols-2">
      <section className="min-w-0 space-y-3">
        <h2 className="font-pixel text-xl">League top players</h2>
        <SquadTab squad={squad} defaultSort="ga" limit={10} showClub />
      </section>
      <section className="min-w-0 space-y-3">
        <h2 className="font-pixel text-xl">Team squad</h2>
        <SquadTab squad={squad.slice(0, 12)} />
      </section>
      <DevDataToggle mode={mode ?? "demo"} />
    </div>
  );
}
