import { Fragment } from "react";
import Link from "next/link";
import { Swords } from "lucide-react";
import { SignalBadge } from "@/components/SignalBadge";
import { InfoTip } from "@/app/components/InfoTip";
import { getTeamDetailHref } from "@/lib/format";
import { getNemesis, NEMESIS_MIN_MATCHES, NEMESIS_VOTES } from "@/lib/nemesis";

/**
 * The club that has this one's number, all-time: of the opponents met at least
 * twenty times, the one with the most of five votes (most meetings, most losses,
 * worst goal difference, fewest points per game, lowest win rate). A tie on
 * votes names every club in it. The Nemesis tab breaks the votes down.
 *
 * Same shape as `ClubWindowBadges`: own fetch, own `<Suspense>`, failure
 * swallowed rather than taken out on the page around it.
 */
export async function NemesisBadge({ clubId, name }: { clubId: string; name: string }) {
  const result = await getNemesis(clubId).catch(() => null);
  if (!result) return null;
  const { nemeses, opponents } = result;

  return (
    <SignalBadge className="border-accent-cold-border bg-accent-cold-glow text-accent-cold-soft">
      <Swords className="mr-1 h-3.5 w-3.5" />
      {/* One span: the badge is a flex row, which drops the bare spaces between items. */}
      <span>
        {nemeses.length > 1 ? "Nemeses" : "Nemesis"} ·{" "}
        {nemeses.map(({ record }, i) => (
          <Fragment key={record.clubId}>
            {i > 0 && ", "}
            <Link href={getTeamDetailHref(record.clubId)} className="hover:underline">
              {record.name}
            </Link>
          </Fragment>
        ))}
      </span>
      <InfoTip className="ml-1">
        {nemeses.map(({ record, won }) => (
          <p key={record.clubId}>
            <span className="font-medium text-text-primary">{record.name}</span> took{" "}
            <span className="font-value">{won.length}</span> of{" "}
            <span className="font-value">{NEMESIS_VOTES.length}</span> votes. {name}&apos;s record
            against them in <span className="font-value">{record.matches}</span> games is{" "}
            <span className="font-value whitespace-nowrap">
              {record.wins}W {record.draws}D {record.losses}L
            </span>
            .
          </p>
        ))}
        <p className="mt-1.5">
          One vote each goes to the club {name} has played most, lost to most, and has the worst
          goal difference, fewest points per game and lowest win rate against. Only the{" "}
          <span className="font-value">{opponents}</span> clubs {name} has played at least{" "}
          <span className="font-value">{NEMESIS_MIN_MATCHES}</span> times count.
        </p>
      </InfoTip>
    </SignalBadge>
  );
}
