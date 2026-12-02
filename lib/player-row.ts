import type { MinutesValuePlayer } from "@/app/types";
import { canonicalLeagueName } from "@/lib/leagues";
import type { PlayerStatsResult } from "@/lib/player-aggregation";

/** clubId → name and crest, as data/clubs.json keeps them: names a player's recent opponents. */
export type ClubMap = Record<string, { name: string; logoUrl: string }>;

/** Writes one player's fetched stats into their published row (data/minutes-value.json). The
 *  data workflow does it for the whole pool, a player's own refresh (lib/refresh-player.ts)
 *  for one. A field the fetch came back without keeps the row's value. */
export function applyPlayerStats(
  p: MinutesValuePlayer,
  s: PlayerStatsResult,
  fetchedAt: number,
): void {
  p.fetchedAt = fetchedAt;
  p.minutes = s.minutes;
  p.totalMatches = s.appearances || p.totalMatches;
  p.goals = s.goals;
  p.assists = s.assists;
  p.penaltyGoals = s.penaltyGoals;
  p.penaltyMisses = s.penaltyMisses;
  p.intlGoals = s.intlGoals;
  p.intlAssists = s.intlAssists;
  p.intlMinutes = s.intlMinutes;
  p.intlAppearances = s.intlAppearances;
  p.intlPenaltyGoals = s.intlPenaltyGoals;
  p.intlCareerCaps = s.intlCareerCaps;
  p.gamesMissed = s.gamesMissed;
  p.totalGames = s.totalGames;

  if (s.club) p.club = s.club;
  if (s.clubLogoUrl) p.clubLogoUrl = s.clubLogoUrl;
  // Canonical even for cache entries aggregated before the spelling was unified.
  if (s.league) p.league = canonicalLeagueName(s.league);
  if (s.nationality) p.nationality = s.nationality;
  if (s.nationalityFlagUrl) p.nationalityFlagUrl = s.nationalityFlagUrl;
  if (s.leagueLogoUrl) p.leagueLogoUrl = s.leagueLogoUrl;
  if (s.contractExpiry) p.contractExpiry = s.contractExpiry;
  if (s.playedPosition) p.playedPosition = s.playedPosition;
  if (s.recentForm?.length) p.recentForm = s.recentForm;
  if (s.positionStats?.length) p.positionStats = s.positionStats;
  if (s.currentClubStats) p.currentClubStats = s.currentClubStats;
  if (s.marketValue) {
    p.marketValue = s.marketValue;
    p.marketValueDisplay = s.marketValueDisplay;
  }
  if (s.age) p.age = s.age;

  if (s.isCurrentIntl) p.isCurrentIntl = true;
  else delete p.isCurrentIntl;
  if (s.nationalTeamId) p.nationalTeamId = s.nationalTeamId;
  else delete p.nationalTeamId;
  if (s.lastIntlGame) p.lastIntlGame = s.lastIntlGame;
  else delete p.lastIntlGame;
  if (s.isNewSigning) p.isNewSigning = true;
  else delete p.isNewSigning;
  if (s.isOnLoan) p.isOnLoan = true;
  else delete p.isOnLoan;
}

/** Names each of the player's recent opponents the club map knows. */
export function nameOpponents(p: MinutesValuePlayer, clubs: ClubMap): void {
  for (const m of p.recentForm ?? []) {
    const club = m.opponentClubId && !m.opponentName ? clubs[m.opponentClubId] : undefined;
    if (club) {
      m.opponentName = club.name;
      m.opponentLogoUrl = club.logoUrl;
    }
  }
}
