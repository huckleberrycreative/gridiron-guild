import { expect, it } from 'bun:test';
import { isInactiveTeam, withoutInactiveTeams } from '../src/lib/inactiveTeams';

it('recognizes the inactive franchise under either spelling', () => {
  expect(isInactiveTeam('The American Lurkers')).toBe(true);
  expect(isInactiveTeam('American Lurkers')).toBe(true);
  expect(isInactiveTeam('Sylvan Park Forresters')).toBe(false);
  expect(isInactiveTeam('Nashville Kats')).toBe(false);
  expect(isInactiveTeam('')).toBe(false);
  expect(isInactiveTeam(null)).toBe(false);
  expect(isInactiveTeam(undefined)).toBe(false);
});

it('drops inactive teams from a standings-like list without reordering the rest', () => {
  const standings = [
    { id: '1', name: 'Brock Party' },
    { id: '2', name: 'The American Lurkers' },
    { id: '3', name: 'Fire Ants' },
  ];
  expect(withoutInactiveTeams(standings).map((t) => t.name)).toEqual(['Brock Party', 'Fire Ants']);
});
