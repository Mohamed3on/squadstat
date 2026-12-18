/** The tags on the on-demand scrapes (CONTEXT.md), one per club, nation or league, so the
 *  refresh of a club's, nation's or league's page (app/api/refresh) clears only its own. */
export const managerTag = (clubId: string) => `manager-${clubId}`;
export const nationalTeamTag = (teamId: string) => `national-team-${teamId}`;
export const nemesisTag = (clubId: string) => `nemesis-${clubId}`;
export const leagueTag = (code: string) => `league-${code}`;
