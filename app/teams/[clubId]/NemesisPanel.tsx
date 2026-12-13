import { ArrowUpRight } from "lucide-react";
import { ClubCell } from "@/components/ClubCell";
import { SectionPanel } from "@/components/SectionPanel";
import { getNemesis, headToHeadUrl, NEMESIS_MIN_MATCHES, NEMESIS_VOTES } from "@/lib/nemesis";

/**
 * How the hero's nemesis chip was decided: each of the five votes, the opponent
 * it went to and that opponent's figure. A row that went to the nemesis takes
 * the bad-outcome wash, so the winning votes read at a glance.
 */
export async function NemesisPanel({ clubId, name }: { clubId: string; name: string }) {
  const result = await getNemesis(clubId).catch(() => null);
  if (!result) return null;
  const { nemeses, votes, opponents } = result;
  const nemesisIds = new Set(nemeses.map((n) => n.record.clubId));

  return (
    <SectionPanel
      title={nemeses.length > 1 ? "Nemeses" : "Nemesis"}
      className="max-w-xl"
      aside={
        <a
          href={headToHeadUrl(clubId)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs text-text-secondary transition-colors hover:text-text-primary"
        >
          Every head-to-head
          <ArrowUpRight className="h-3 w-3" />
        </a>
      }
    >
      <p className="mb-3 text-xs text-text-secondary">
        {name}&apos;s worst all-time records among the{" "}
        <span className="font-value">{opponents}</span> clubs met{" "}
        <span className="font-value">{NEMESIS_MIN_MATCHES}</span>+ times. The most votes out of{" "}
        <span className="font-value">{NEMESIS_VOTES.length}</span> makes a nemesis.
      </p>
      <div className="overflow-x-auto rounded-xl border border-border-subtle">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border-subtle bg-black/20 text-[10px] uppercase tracking-[0.18em] text-text-muted">
              <th className="px-3 py-2 text-left font-normal">Vote</th>
              <th className="px-3 py-2 text-left font-normal">Club</th>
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
                <td className="px-3 py-2.5 text-text-secondary">{label}</td>
                <td className="px-3 py-2.5">
                  <div className="space-y-1.5">
                    {leaders.map((r) => (
                      <ClubCell key={r.clubId} id={r.clubId} name={r.name} />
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
    </SectionPanel>
  );
}
