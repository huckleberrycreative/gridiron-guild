import { PPG_2025, DYNASTY_POS_RANK, POSITION_CURVE_2025 } from '@/data/projectionInputs2027';
export const CAP_TOTAL = 1000;
export const SEVEN_KEEPER_LIMIT = 600;
export const BASELINE_DRAFT_BUDGET = 400;
export const SLOTS = ['QB', 'RB', 'RB', 'WR', 'WR', 'FLEX', 'FLEX', 'FLEX', 'OP'] as const;
export const REPLACEMENT_PPG: Record<(typeof SLOTS)[number], number> = { QB: 16, OP: 16, RB: 11, WR: 9.5, FLEX: 10 };

export type PlanPlayer = { id: string; name: string; position: string; salary: number; ppg: number };
export type LineupSlot = { slot: string; player: PlanPlayer | null; ppg: number };

const fits = (slot: string, pos: string) =>
  slot === 'OP' ? true : slot === 'FLEX' ? ['RB', 'WR', 'TE'].includes(pos) : slot === pos;

/**
 * Graduated fall-draft scale, spread across open starting spots. Baseline: $400 for 2 open starters ($200 each)
 * = replacement level. Per spot, $450 ≈ 1.5x (top-5/10 RB), $50 ≈ 0.77x (≈RB35). Linear between, clamped 0.6–1.6.
 */
export const BASELINE_OPEN_STARTERS = 2;
export function draftMultiplier(budget: number, openStarters = BASELINE_OPEN_STARTERS) {
  if (openStarters <= 0) return 1;
  const base = BASELINE_DRAFT_BUDGET / BASELINE_OPEN_STARTERS;
  const per = budget / openStarters;
  const m = per >= base ? 1 + 0.5 * (per - base) / 250 : 1 - 0.23 * (base - per) / 150;
  return Math.min(1.6, Math.max(0.6, m));
}

export function projectLineup(kept: PlanPlayer[], budget = BASELINE_DRAFT_BUDGET): LineupSlot[] {
  // Fill with keepers that beat baseline replacement, then price the remaining openings by budget per spot.
  const pool = [...kept].sort((a, b) => b.ppg - a.ppg);
  const used = new Set<string>();
  const filled = SLOTS.map(slot => {
    const p = pool.find(x => !used.has(x.id) && fits(slot, x.position) && x.ppg > REPLACEMENT_PPG[slot]);
    if (p) used.add(p.id);
    return { slot, player: p ?? null };
  });
  const mult = draftMultiplier(budget, filled.filter(f => !f.player).length);
  return filled.map(f => ({ ...f, ppg: f.player ? f.player.ppg : REPLACEMENT_PPG[f.slot] * mult }));
}

export type KeeperStatus = { legal: boolean; message: string };
export function keeperStatus(count: number, total: number): KeeperStatus {
  if (count <= 5) return total <= CAP_TOTAL
    ? { legal: true, message: `${count}/5 keepers (any salary)` }
    : { legal: true, message: `${count}/5 keepers — $${total - CAP_TOTAL} over cap, luxury tax applies` };
  if (count <= 7) return total <= SEVEN_KEEPER_LIMIT
    ? { legal: true, message: `${count}/7 keepers, $${total} of $${SEVEN_KEEPER_LIMIT}` }
    : { legal: false, message: `${count} keepers must total $${SEVEN_KEEPER_LIMIT} or less` };
  return { legal: false, message: `Max 7 keepers (${count} selected)` };
}

export function gradeFor(weekly: number) {
  if (weekly >= 138) return 'Frontrunner';
  if (weekly >= 130) return 'Contender';
  if (weekly >= 125) return 'Fringe';
  return "Welcome to Ruggable Orientation, You're Headed to the Toilet Bowl Because You're DooDoo";
}


export const normName = (n: string) =>
  n.toLowerCase().replace(/-/g, ' ').replace(/[^a-z ]/g, '').split(/\s+/).filter(w => w && !['jr', 'sr', 'ii', 'iii', 'iv'].includes(w)).join(' ');

/** PPG implied by a dynasty positional rank: the Nth-best 2025 average at that position. */
export function dynastyImpliedPpg(position: string, rank: number | undefined) {
  const curve = POSITION_CURVE_2025[position];
  if (!curve || !rank) return null;
  return curve[Math.min(rank, curve.length) - 1];
}

export type ProjectionInputs = { ppg26: number | null; gp26: number; ppg25: number | null; gp25: number; dynasty: number | null };

/**
 * 2027 projection blend: 2026 actual 40%, 2025 average 30%, dynasty-implied 30%.
 * Each season's weight shrinks when a player has played under 8 games (injury-shortened
 * samples), and missing inputs drop out with the remaining weights renormalised.
 */
export function blendProjection({ ppg26, gp26, ppg25, gp25, dynasty }: ProjectionInputs) {
  // Breakout / new role: a full 2026 sample (8+ games) at least 25% above 2025 stands on its own.
  if (ppg26 != null && gp26 >= 8 && ppg26 > 0 && (ppg25 == null || ppg26 >= ppg25 * 1.25)) return ppg26;
  const parts: [number | null, number][] = [
    [ppg26, 0.4 * Math.min(1, gp26 / 8)],
    [ppg25, 0.3 * Math.min(1, gp25 / 8)],
    [dynasty, 0.3],
  ];
  const used = parts.filter(([v, w]) => v != null && w > 0) as [number, number][];
  const wsum = used.reduce((s, [, w]) => s + w, 0);
  if (!wsum) return ppg26 ?? 0;
  return used.reduce((s, [v, w]) => s + v * w, 0) / wsum;
}

export function project2027(name: string, position: string, ppg26: number | null, gp26: number) {
  const key = normName(name);
  const [ppg25, gp25] = PPG_2025[key] ?? [null, 0];
  return blendProjection({ ppg26, gp26, ppg25, gp25, dynasty: dynastyImpliedPpg(position, DYNASTY_POS_RANK[key]) });
}
