import { describe, it, expect } from 'vitest';
import { applyRule, playoffRule, toiletRule, rollingPairAverage, neededSecondWeek, roundRange, mathematicallyEliminated, raceStandings } from '@/lib/livePlayoffs';

describe('live playoffs', () => {
  it('assigns seed rules', () => {
    expect([1, 2, 3, 4, 5].map(playoffRule)).toEqual(['best', 'best', 'average', 'average', 'lowest']);
    expect([6, 7, 8, 9].map(toiletRule)).toEqual(['best', 'best', 'average', 'average']);
  });
  it('averages rolling week pairs with the seed rule', () => {
    const w = [{ week: 1, score: 100 }, { week: 2, score: 140 }, { week: 3, score: 120 }];
    expect(rollingPairAverage(w, 'best')).toBe(140);
    expect(rollingPairAverage(w, 'lowest')).toBe(110);
    expect(rollingPairAverage(w, 'average')).toBe(125);
  });
  it('computes the week 15 score needed for a target', () => {
    expect(neededSecondWeek('best', 120, 138)).toBe(138);
    expect(neededSecondWeek('average', 130, 150.8)).toBeCloseTo(171.6);
    expect(neededSecondWeek('lowest', 125, 150.8)).toBeNull();
  });
  it('eliminates a team once two others are guaranteed above its ceiling', () => {
    const r = [roundRange('best', 120), roundRange('best', 130), roundRange('lowest', 110)];
    expect(mathematicallyEliminated(r, 2)).toBe(true);
    expect(mathematicallyEliminated(r, 0)).toBe(false);
    expect(applyRule('lowest', 125, 160)).toBe(125);
  });
  it('gives an averaging seed the week 15 score needed to pass a clubhouse score', () => {
    // Banked 100 in Week 14; a rival sitting on 150 means averaging 150 → 200 needed.
    expect(neededSecondWeek('average', 100, 150)).toBe(200);
    expect(neededSecondWeek('average', 152.22, 158.18)).toBeCloseTo(164.14);
  });
  it('ranks a head-to-head race by current round score and sets the finish at the projected winner', () => {
    const { lanes, finish } = raceStandings([
      { id: 'best', rule: 'best', w14: 109, live: 40, projected: 120 },
      { id: 'avg', rule: 'average', w14: 87, live: 50, projected: 130 },
    ]);
    expect(lanes.map(l => l.id)).toEqual(['best', 'avg']);
    expect(lanes[0].current).toBe(109);
    expect(lanes[1].current).toBe(68.5);
    expect(finish).toBe(120);
  });
});
