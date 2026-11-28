import { describe, it, expect } from 'bun:test';
import { projectLineup, keeperStatus, gradeFor } from '../src/lib/financialPlanning';

describe('financialPlanning', () => {
  it('fills empty slots with replacement level', () => {
    const total = projectLineup([], 400 * 33 / 14).reduce((s, x) => s + x.ppg, 0);
    expect(total).toBe(16 + 11 * 2 + 9.5 * 2 + 10 * 3 + 16);
  });
  it('uses kept players above replacement', () => {
    const l = projectLineup([{ id: 'a', name: 'A', position: 'QB', salary: 100, ppg: 25 }, { id: 'b', name: 'B', position: 'QB', salary: 50, ppg: 20 }]);
    expect(l[0].ppg).toBe(25); expect(l[8].ppg).toBe(20);
  });
  it('enforces 5-any or 7-under-600', () => {
    expect(keeperStatus(5, 900).legal).toBe(true);
    expect(keeperStatus(5, 1200).legal).toBe(true);
    expect(keeperStatus(6, 601).legal).toBe(false);
    expect(keeperStatus(7, 600).legal).toBe(true);
    expect(keeperStatus(8, 100).legal).toBe(false);
  });
  it('grades by weekly projection', () => {
    expect(gradeFor(138)).toBe('Frontrunner');
    expect(gradeFor(130)).toBe('Contender');
    expect(gradeFor(125)).toBe('Fringe');
    expect(gradeFor(124.9)).toMatch(/Toilet Bowl/);
  });
});
import { blendProjection } from '../src/lib/financialPlanning';
describe('2027 projection blend', () => {
  it('weights 40/30/30 with full samples', () => {
    expect(blendProjection({ ppg26: 20, gp26: 10, ppg25: 10, gp25: 17, dynasty: 10 })).toBeCloseTo(14);
  });
  it('discounts an injury-shortened season', () => {
    const v = blendProjection({ ppg26: 7.7, gp26: 4, ppg25: 13.4, gp25: 16, dynasty: 13 });
    expect(v).toBeGreaterThan(11);
  });
});
import { draftMultiplier } from '../src/lib/financialPlanning';
describe('fall draft budget scaling', () => {
  it('is neutral at $400 and graduated above/below', () => {
    expect(draftMultiplier(400)).toBe(1);
    expect(draftMultiplier(900)).toBeGreaterThan(draftMultiplier(600));
    expect(draftMultiplier(600)).toBeGreaterThan(1);
    expect(draftMultiplier(100)).toBeLessThan(1);
    expect(draftMultiplier(900, 3)).toBeGreaterThan(draftMultiplier(400, 3));
    expect(draftMultiplier(100, 3)).toBeLessThan(1);
    expect(draftMultiplier(400, 3)).toBe(1);
  });
  it('spreads budget across open spots so keeping nobody is not rewarded', () => {
    expect(draftMultiplier(1000, 9, 0)).toBeLessThan(1.1);
    expect(draftMultiplier(900, 3, 7)).toBeGreaterThan(1.4);
    expect(draftMultiplier(200, 3, 7)).toBeLessThan(0.85);
  });
});
