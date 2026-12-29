import { describe, it, expect } from 'vitest';
import { applyRule, playoffRule, toiletRule, rollingPairAverage, neededSecondWeek, roundRange, mathematicallyEliminated, raceScore, raceStandings, finalProjection, finalFinishLine } from '@/lib/livePlayoffs';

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
  it('starts every racer at 0 and averages an averaging team only past its banked week', () => {
    expect(raceScore('average', 109.3, 0)).toBe(0);
    expect(raceScore('average', 109.3, 100)).toBe(100);
    expect(raceScore('average', 109.3, 109.3)).toBe(109.3);
    expect(raceScore('average', 109, 129)).toBe(119);
    expect(raceScore('best', 87.1, 40)).toBe(40);
    expect(raceScore('best', 87.1, 140)).toBe(140);
  });
  it('ranks the race by race score and sets the finish at the projected winner', () => {
    const { lanes, finish } = raceStandings([
      { id: 'best', rule: 'best', w14: 87, live: 40, projected: 120 },
      { id: 'avg', rule: 'average', w14: 109, live: 50, projected: 139 },
    ]);
    expect(lanes.map(l => l.id)).toEqual(['avg', 'best']);
    expect(lanes[0].current).toBe(50);
    expect(finish).toBe(124);
  });
  it('sets the finish line 20 points above the highest Week 17 projection', () => {
    expect(finalFinishLine([132.8, 129.3])).toBeCloseTo(152.8);
    expect(finalFinishLine([115.5, 78.7])).toBeCloseTo(135.5);
  });
  it('can project the championship race from Week 17 alone', () => {
    const race = finalProjection([{ score: 35, final: false, projected: 132.8 }], 120);
    expect(race.total).toBe(35);
    expect(race.expected).toEqual([132.8]);
    expect(race.projectedTotal).toBeCloseTo(132.8);
  });
  it('projects the two-week final from real points plus each open week\'s projection', () => {
    // Week 16 live at 60 with ESPN projecting 127.2; Week 17 not started, no ESPN number yet -> season average.
    const live = finalProjection([{ score: 60, final: false, projected: 127.2 }, {}], 130);
    expect(live.total).toBe(60);
    expect(live.expected).toEqual([127.2, 130]);
    expect(live.projectedTotal).toBeCloseTo(257.2);
    // A final week counts as scored even when below its projection; a live week never projects below points in.
    const wk17 = finalProjection([{ score: 110, final: true, projected: 127.2 }, { score: 150, final: false, projected: 134.8 }], 130);
    expect(wk17.total).toBe(260);
    expect(wk17.projectedTotal).toBe(260);
  });
});
