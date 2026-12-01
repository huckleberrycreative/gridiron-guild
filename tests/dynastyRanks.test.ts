import { expect, it } from 'bun:test';
import { coreWeeklyComparison, calculateDynastyRanks, type DynastyInput } from '../src/lib/dynastyRanks';

it('compares weekly core output against the mean of optimized league cores', () => {
  const cores = [{ ppw: 80 }, { ppw: 100 }, { ppw: 120 }];
  expect(coreWeeklyComparison(120, cores)).toEqual({ average: 100, aboveAverage: 20 });
  expect(coreWeeklyComparison(80, cores).aboveAverage).toBe(-20);
  expect(coreWeeklyComparison(100, cores).aboveAverage).toBe(0);
});

const player = (id: string, team: string, position: string, ppg: number, s27: number): DynastyInput => ({
  id,
  name: `${team} ${position}`,
  position,
  ppg,
  s27,
  value: ppg * 10,
  teamId: team,
  team,
  age: 25,
});

const rosterFor = (team: string, bump: number): DynastyInput[] => [
  player(`${team}-qb`, team, 'QB', 18 + bump, 120),
  player(`${team}-rb`, team, 'RB', 15 + bump, 100),
  player(`${team}-wr1`, team, 'WR', 14 + bump, 90),
  player(`${team}-wr2`, team, 'WR', 12 + bump, 70),
  player(`${team}-te`, team, 'TE', 10 + bump, 50),
];

const TEAMS = ['Brock Party', 'Fire Ants', 'Sylvan Park Forresters', 'Franklin Fanatics', 'Nashville Kats'];
const league = TEAMS.flatMap((team, i) => rosterFor(team, i));
const withLurkers = [...league, ...rosterFor('The American Lurkers', 0)];

it('keeps the inactive franchise out of the dynasty graded field', () => {
  const ranked = calculateDynastyRanks(withLurkers);
  expect(ranked).toHaveLength(TEAMS.length);
  expect(ranked.some((t) => /Lurkers/i.test(t.name))).toBe(false);
  expect(ranked.flatMap((t) => t.keepers.map((p) => p.name)).some((n) => /Lurkers/i.test(n))).toBe(false);
});

it('keeps the inactive franchise out of the league replacement baseline and grading', () => {
  const without = calculateDynastyRanks(league);
  const withInactive = calculateDynastyRanks(withLurkers);
  expect(withInactive.map((t) => [t.id, t.ppw, t.grade, t.playoff, t.champ])).toEqual(
    without.map((t) => [t.id, t.ppw, t.grade, t.playoff, t.champ])
  );
});