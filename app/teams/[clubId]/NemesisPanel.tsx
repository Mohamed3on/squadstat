import { ArrowUpRight } from "lucide-react";
import { ClubCell } from "@/components/ClubCell";
import { EmptyNote } from "@/components/EmptyNote";
import { getNemesis, headToHeadUrl, NEMESIS_MIN_MATCHES } from "@/lib/nemesis";

/**
 * The Nemesis tab: how the hero's nemesis chip was decided. Each row is one
 * vote, the club it went to and that club's figure. A row that went to the
 * nemesis takes the bad-outcome wash and names it in the chip's red, so the
 * winning votes read at a glance.
 */
export async function NemesisPanel({ clubId, name }: { clubId: string; name: string }) {
  const result = await getNemesis(clubId).catch(() => undefined);
  if (result === undefined)
    return (
      <EmptyNote>
        Transfermarkt didn&apos;t send {name}&apos;s head-to-head records. Refresh the page to try
        again.
      </EmptyNote>
    );
  if (!result)
    return (
      <EmptyNote>
        {name} hasn&apos;t played any club <span className="font-value">{NEMESIS_MIN_MATCHES}</span>{" "}
        times yet, so it has no nemesis.
      </EmptyNote>
    );
  const { nemeses, votes, opponents } = result;
  const nemesisIds = new Set(nemeses.map((n) => n.record.clubId));

  return (
    <div className="max-w-xl space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
        <p className="text-xs text-text-secondary">
          Each row is one vote: the club with that all-time record, among the{" "}
          <span className="font-value">{opponents}</span> clubs {name} has played at least{" "}
          <span className="font-value">{NEMESIS_MIN_MATCHES}</span> times.{" "}
          {nemeses.length > 1
            ? "The clubs tied on the most votes are its nemeses."
            : "The club with the most votes is its nemesis."}
        </p>
        <a
          href={headToHeadUrl(clubId)}
          target="_blank"
          rel="noopener noreferrer"
          className="-my-2 inline-flex shrink-0 items-center gap-1 py-2 text-xs text-text-secondary transition-colors hover:text-text-primary"
        >
          All head-to-heads
          <ArrowUpRight className="h-3 w-3" />
        </a>
      </div>
      <div className="overflow-x-auto rounded-xl border border-border-subtle">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border-subtle bg-black/20 text-[10px] uppercase tracking-[0.18em] text-text-muted">
              <th className="hidden px-3 py-2 text-left font-normal sm:table-cell">Vote</th>
              <th className="px-3 py-2 text-left font-normal">
                <span className="sm:hidden">Vote</span>
                <span className="hidden sm:inline">Club</span>
              </th>
              <th className="px-3 py-2 text-right font-normal">Figure</th>
            </tr>
          </thead>
          <tbody>
            {votes.map(({ label, figure, leaders }) => (
              <tr
                key={label}
                className={`border-b border-border-subtle/50 last:border-0 ${
                  leaders.some((r) => nemesisIds.has(r.clubId)) ? "bg-accent-cold/5" : ""
                }`}
              >
                <td className="hidden px-3 py-2.5 text-text-secondary sm:table-cell">{label}</td>
                {/* A phone's table is too narrow for three columns without cutting a
                    club's name, so there the vote's label sits above its club. */}
                <td className="px-3 py-2.5">
                  <p className="mb-1 text-xs text-text-secondary sm:hidden">{label}</p>
                  <div className="space-y-1.5">
                    {leaders.map((r) => (
                      <ClubCell
                        key={r.clubId}
                        id={r.clubId}
                        name={r.name}
                        // The chip's red, on the nemesis only: every row is a worst
                        // record, so red elsewhere would say nothing.
                        tone={nemesisIds.has(r.clubId) ? "text-accent-cold-soft" : ""}
                      />
                    ))}
                  </div>
                </td>
                <td className="px-3 py-2.5 text-right font-value text-text-primary whitespace-nowrap">
                  {figure}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
