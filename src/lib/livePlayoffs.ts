// Live playoff bracket math (pure, testable). Round 1 = Weeks 14-15 with a
// per-seed rule (best / average / lowest); top two advance to a Weeks 16-17
// two-week total final.
export type Rule = 'best' | 'average' | 'lowest';
export const HISTORIC_TARGET = 150.8;

export const playoffRule = (seed: number): Rule => (seed <= 2 ? 'best' : seed <= 4 ? 'average' : 'lowest');
export const toiletRule = (seed: number): Rule => (seed <= 7 ? 'best' : 'average');

export const applyRule = (rule: Rule, a: number, b: number) =>
  rule === 'best' ? Math.max(a, b) : rule === 'lowest' ? Math.min(a, b) : (a + b) / 2;

/** Rule-applied average over every consecutive regular-season pair (Wk 1-2, 2-3, ...). */
export function rollingPairAverage(weekly: { week: number; score: number }[], rule: Rule): number | null {
  const byWeek = new Map(weekly.map(w => [w.week, w.score]));
  const vals: number[] = [];
  [...byWeek.keys()].sort((a, b) => a - b).forEach(w => {
    if (byWeek.has(w + 1)) vals.push(applyRule(rule, byWeek.get(w)!, byWeek.get(w + 1)!));
  });
  return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
}

/** Week-15 score needed to reach `target` with `w14` banked; null = impossible. */
export function neededSecondWeek(rule: Rule, w14: number, target: number): number | null {
  if (rule === 'best') return w14 >= target ? 0 : target;
  if (rule === 'average') return Math.max(0, 2 * target - w14);
  return w14 >= target ? target : null; // lowest: both weeks must clear it
}

/** Possible round-score range once Week 14 is in (Week 15 unknown, >= 0). */
export function roundRange(rule: Rule, w14: number): [number, number] {
  if (rule === 'best') return [w14, Infinity];
  if (rule === 'average') return [w14 / 2, Infinity];
  return [0, w14];
}

/** Mathematically out: at least two others are guaranteed to finish above this team's ceiling. */
export function mathematicallyEliminated(ranges: [number, number][], i: number, slots = 2): boolean {
  const ceiling = ranges[i][1];
  return ranges.filter((r, j) => j !== i && r[0] > ceiling).length >= slots;
}

export interface Racer { id: string; rule: Rule; w14: number; live: number; projected: number }
/** Race score: everyone starts at 0 on this week's points; an averaging team's points past its banked week are averaged with it. */
export function raceScore(rule: Rule, w14: number, live: number) {
  return rule === 'average' && live > w14 ? (live + w14) / 2 : live;
}
/** Head-to-head race for one spot: current and projected race scores, leader first, plus the finish-line score. */
export function raceStandings(racers: Racer[]) {
  const lanes = racers.map(r => ({
    id: r.id,
    current: raceScore(r.rule, r.w14, r.live),
    projected: raceScore(r.rule, r.w14, Math.max(r.live, r.projected)),
  })).sort((a, b) => b.current - a.current);
  // Finish line = the projected winning score, so the winner crosses it as the week goes final.
  const finish = Math.max(1, ...lanes.map(l => Math.max(l.current, l.projected)));
  return { lanes, finish };
}

export interface FinalWeek { score?: number | null; final?: boolean; projected?: number | null }
/** Championship finish line: 20 points beyond the highest projected two-week total. */
export function finalFinishLine(projectedTotals: number[]) {
  return Math.max(0, ...projectedTotals) + 20;
}

/** Two-week final: real points so far, each week's expected score (never below points already in) and the projected finish. */
export function finalProjection(weeks: FinalWeek[], fallback: number) {
  const expected = weeks.map(w => (w.final ? w.score ?? 0 : Math.max(w.score ?? 0, w.projected ?? fallback)));
  return {
    total: weeks.reduce((a, w) => a + (w.score ?? 0), 0),
    expected,
    projectedTotal: expected.reduce((a, b) => a + b, 0),
  };
}

export interface SimTeam {
  id: string; rule: Rule; mean: number; sd: number;
  /** Known weekly score (final or live) per playoff week. */
  known: Partial<Record<14 | 15 | 16 | 17, { score: number; final: boolean; projected?: number }>>;
}

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
function normal(r: () => number) { const u = Math.max(r(), 1e-9); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); }

function drawWeek(t: SimTeam, w: 14 | 15 | 16 | 17, r: () => number) {
  const k = t.known[w];
  if (k?.final) return k.score;
  if (k) { // in progress: centre on ESPN projection, never below what's already scored
    const m = Math.max(k.score, k.projected ?? t.mean);
    // Uncertainty shrinks as the week is played: full spread before kickoff, half once the points are in.
    const left = m > 0 ? Math.min(1, Math.max(0, 1 - k.score / m)) : 0;
    return Math.max(k.score, m + normal(r) * t.sd * (0.5 + 0.5 * left));
  }
  return Math.max(0, t.mean + normal(r) * t.sd);
}

/** Monte Carlo odds to advance and to win; deterministic for a given seed. */
export function simulateOdds(teams: SimTeam[], runs = 5000, seed = 7) {
  const r = rng(seed);
  const adv = teams.map(() => 0), win = teams.map(() => 0);
  for (let n = 0; n < runs; n++) {
    const round = teams.map(t => applyRule(t.rule, drawWeek(t, 14, r), drawWeek(t, 15, r)));
    const order = round.map((s, i) => [s, i] as const).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
    const fin = [order[0][1], order[1][1]];
    fin.forEach(i => adv[i]++);
    const tot = fin.map(i => drawWeek(teams[i], 16, r) + drawWeek(teams[i], 17, r));
    win[tot[0] >= tot[1] ? fin[0] : fin[1]]++;
  }
  return teams.map((_, i) => ({ advance: adv[i] / runs, win: win[i] / runs }));
}
