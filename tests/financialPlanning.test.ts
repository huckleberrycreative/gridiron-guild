import { describe, it, expect } from 'bun:test';
import { projectLineup, keeperStatus, gradeFor } from '../src/lib/financialPlanning';

describe('financialPlanning', () => {
  it('fills empty slots with replacement level', () => {
    const total = projectLineup(Array.from({ length: 7 }, (_, i) => ({ id: String(i), name: '', position: 'K', salary: 0, ppg: 0 })), 400).reduce((s, x) => s + x.ppg, 0);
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
    expect(gradeFor(130)).toBe('Frontrunner');
    expect(gradeFor(125)).toBe('Title Contender');
    expect(gradeFor(120)).toBe('Fringe');
    expect(gradeFor(119.9)).toMatch(/Toilet Bowl/);
  });
});
import { blendProjection } from '../src/lib/financialPlanning';
describe('2027 projection blend', () => {
  it('weights 40/30/30 with full samples', () => {
    expect(blendProjection({ ppg26: 12, gp26: 10, ppg25: 10, gp25: 17, dynasty: 10 })).toBeCloseTo(10.8);
  });
  it('discounts an injury-shortened season', () => {
    const v = blendProjection({ ppg26: 7.7, gp26: 4, ppg25: 13.4, gp25: 16, dynasty: 13 });
    expect(v).toBeGreaterThan(11);
  });
});
import { draftMultiplier } from '../src/lib/financialPlanning';
describe('fall draft budget scaling', () => {
  it('is 100% at 7 keepers with $400 and graduated up and down', () => {
    expect(draftMultiplier(400, 7)).toBe(1);
    expect(draftMultiplier(428, 7)).toBeGreaterThanOrEqual(1);
    expect(11 * draftMultiplier(900, 7)).toBeGreaterThan(16);
    expect(11 * draftMultiplier(100, 7)).toBeLessThan(9);
  });
  it('does not reward keeping nobody', () => {
    const total = (k: number, b: number) => projectLineup(Array.from({ length: k }, (_, i) => ({ id: String(i), name: '', position: 'K', salary: 0, ppg: 0 })), b).reduce((s, x) => s + x.ppg, 0);
    expect(total(1, 966)).toBeLessThan(125);
  });
});
describe('breakout seasons', () => {
  it('uses the 2026 average for a full-sample breakout', () => {
    expect(blendProjection({ ppg26: 13.3, gp26: 10, ppg25: 3.4, gp25: 14, dynasty: 9.7 })).toBe(13.3);
  });
});
