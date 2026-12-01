/**
 * Teams that are inactive for the current season.
 *
 * They are hidden from league views (standings, season grid, rankings) so their
 * empty rows never occupy a rank, and they are kept out of the fields that
 * simulations and league baselines are computed from.
 */
export const INACTIVE_TEAM_PATTERN = /Lurkers/i;

export const isInactiveTeam = (name?: string | null): boolean =>
  !!name && INACTIVE_TEAM_PATTERN.test(name);

/** Drop inactive teams from any list that carries a team name. */
export const withoutInactiveTeams = <T extends { name: string }>(teams: T[]): T[] =>
  teams.filter((t) => !isInactiveTeam(t.name));
