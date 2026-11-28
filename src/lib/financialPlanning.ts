export const CAP_TOTAL = 1000;
export const SEVEN_KEEPER_LIMIT = 600;
export const BASELINE_DRAFT_BUDGET = 400;
export const SLOTS = ['QB', 'RB', 'RB', 'WR', 'WR', 'FLEX', 'FLEX', 'FLEX', 'OP'] as const;
export const REPLACEMENT_PPG: Record<(typeof SLOTS)[number], number> = { QB: 16, OP: 16, RB: 11, WR: 9.5, FLEX: 10 };

export type PlanPlayer = { id: string; name: string; position: string; salary: number; ppg: number };
export type LineupSlot = { slot: string; player: PlanPlayer | null; ppg: number };

const fits = (slot: string, pos: string) =>
  slot === 'OP' ? true : slot === 'FLEX' ? ['RB', 'WR', 'TE'].includes(pos) : slot === pos;

export function projectLineup(kept: PlanPlayer[]): LineupSlot[] {
  const pool = [...kept].sort((a, b) => b.ppg - a.ppg);
  const used = new Set<string>();
  return SLOTS.map(slot => {
    const repl = REPLACEMENT_PPG[slot];
    const p = pool.find(x => !used.has(x.id) && fits(slot, x.position) && x.ppg > repl);
    if (p) { used.add(p.id); return { slot, player: p, ppg: p.ppg }; }
    return { slot, player: null, ppg: repl };
  });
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
