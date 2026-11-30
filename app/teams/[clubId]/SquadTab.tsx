"use client";

import { useMemo, useState, type ReactNode } from "react";
import { NationalityFlag } from "@/components/NationalityFlag";
import { PlayerListRow } from "@/components/PlayerListRow";
import { StatCell, leadTone } from "@/components/StatCell";
import { SortToggle } from "@/components/SortToggle";
import { getPlayerDetailHref } from "@/lib/format";
import type { MinutesValuePlayer } from "@/app/types";
import { npga } from "@/lib/stats-toggles";
import { getShortPosition } from "@/lib/positions";
import { EmptyNote } from "@/components/EmptyNote";

type SortKey = "value" | "mins" | "games" | "ga" | "pen";

const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: "value", label: "Value" },
  { key: "ga", label: "npG+A" },
  { key: "mins", label: "Mins" },
  { key: "games", label: "Games" },
  { key: "pen", label: "Pen" },
];

function SquadPlayerRow({
  player,
  rank,
  sortBy,
  showClub,
}: {
  player: MinutesValuePlayer;
  rank: number;
  sortBy: SortKey;
  showClub: boolean;
}) {
  const playerNpga = npga(player);
  const penGoals = player.penaltyGoals ?? 0;
  const penMisses = player.penaltyMisses ?? 0;
  const penAttempts = penGoals + penMisses;

  const stats: { key: string; value: ReactNode; label: string }[] = [
    { key: "ga", value: playerNpga, label: "npG+A" },
    { key: "goals", value: player.goals, label: "goals" },
    { key: "assists", value: player.assists, label: "assists" },
    { key: "mins", value: player.minutes.toLocaleString(), label: "mins" },
  ];
  // Value, games and pens only show as the stat the list is sorted by.
  if (sortBy === "value")
    stats.push({ key: "value", value: player.marketValueDisplay, label: "value" });
  if (sortBy === "games") stats.push({ key: "games", value: player.totalMatches, label: "games" });
  if (sortBy === "pen")
    stats.push({
      key: "pen",
      value: penAttempts ? `${penGoals}/${penAttempts}` : "—",
      label: "pens",
    });
  const lead = stats.find((s) => s.key === sortBy)!;
  const support = stats.filter((s) => s !== lead);

  return (
    <PlayerListRow
      href={getPlayerDetailHref(player.playerId)}
      rank={rank}
      name={player.name}
      imageUrl={player.imageUrl}
      detail={
        <>
          {showClub && player.clubLogoUrl && (
            <img
              src={player.clubLogoUrl}
              alt={player.club}
              title={player.club}
              className="h-3.5 w-3.5 shrink-0 object-contain"
            />
          )}
          <NationalityFlag url={player.nationalityFlagUrl} name={player.nationality} />
          <span className="truncate">
            <span title={player.position}>{getShortPosition(player.position)}</span> ·{" "}
            <span className="font-value">{player.age}y</span>
            {sortBy !== "value" && (
              <>
                {" "}
                · <span className="font-value">{player.marketValueDisplay}</span>
              </>
            )}
          </span>
        </>
      }
    >
      <div className="hidden shrink-0 items-center gap-4 sm:flex">
        {support.map((s) => (
          <StatCell key={s.key} value={s.value} label={s.label} className="min-w-12 text-right" />
        ))}
        <div className="h-8 w-px bg-border-subtle" />
      </div>
      <StatCell
        value={lead.value}
        label={lead.label}
        lead
        tone={leadTone(lead.key)}
        className="min-w-12 shrink-0 text-right"
      />
    </PlayerListRow>
  );
}

export function SquadTab({
  squad,
  defaultSort = "value",
  emptyLabel = "No tracked players found for this club.",
  limit,
  showClub = false,
}: {
  squad: MinutesValuePlayer[];
  defaultSort?: SortKey;
  emptyLabel?: string;
  limit?: number;
  showClub?: boolean;
}) {
  const [sortBy, setSortBy] = useState<SortKey>(defaultSort);
  const [sortAsc, setSortAsc] = useState(false);

  const sorted = useMemo(() => {
    const list = [...squad];
    list.sort((a, b) => {
      let diff: number;
      switch (sortBy) {
        case "mins":
          diff = b.minutes - a.minutes;
          break;
        case "games":
          diff = b.totalMatches - a.totalMatches;
          break;
        case "ga":
          diff = npga(b) - npga(a) || a.minutes - b.minutes;
          break;
        case "pen":
          diff = (b.penaltyGoals ?? 0) - (a.penaltyGoals ?? 0);
          break;
        default:
          diff = b.marketValue - a.marketValue;
      }
      return sortAsc ? -diff : diff;
    });
    return limit ? list.slice(0, limit) : list;
  }, [squad, sortBy, sortAsc, limit]);

  if (squad.length === 0) {
    return <EmptyNote>{emptyLabel}</EmptyNote>;
  }

  return (
    <div className="space-y-4">
      <SortToggle
        options={SORT_OPTIONS}
        value={sortBy}
        asc={sortAsc}
        onChange={(key, asc) => {
          setSortBy(key);
          setSortAsc(asc);
        }}
      />

      <div className="space-y-3">
        {sorted.map((player, i) => (
          <SquadPlayerRow
            key={player.playerId}
            player={player}
            rank={i + 1}
            sortBy={sortBy}
            showClub={showClub}
          />
        ))}
      </div>
    </div>
  );
}
