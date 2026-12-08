import { describe, test, expect } from 'bun:test';
import { regularSeason2026Scores, regularSeason2026Standings } from '../src/data/regularSeason2026';

describe('frozen homepage regular season', () => {
  test('includes only completed Weeks 1–13, with 13 scores for each active team', () => {
    expect(Math.max(...regularSeason2026Scores.map((row) => row.week))).toBe(13);
    expect(regularSeason2026Standings).toHaveLength(9);
    for (const team of regularSeason2026Standings) {
      expect(regularSeason2026Scores.filter((row) => row.teamId === team.id)).toHaveLength(13);
      expect(team.wins + team.losses + team.ties).toBe(13);
    }
  });

  test('preserves final Forresters points for without playoff additions', () => {
    const team = regularSeason2026Standings.find((row) => row.name === 'Sylvan Park Forresters');
    expect(team?.rank).toBe(1);
    expect(team?.pointsFor).toBeCloseTo(1804.13, 2);
  });
});