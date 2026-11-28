import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { Layout } from '@/components/layout/Layout';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { usePlayerSalaries } from '@/hooks/usePlayerSalaries';
import { getTeamLogo } from '@/components/TeamLogo';
import { cn } from '@/lib/utils';
import { BASELINE_DRAFT_BUDGET, CAP_TOTAL, gradeFor, keeperStatus, project2027, draftMultiplier, projectLineup, type PlanPlayer } from '@/lib/financialPlanning';

const money = (s?: string) => { const n = Number(String(s ?? '').replace(/[^0-9.]/g, '')); return Number.isFinite(n) ? n : 0; };

export default function FinancialPlanning() {
  const { data = [], isLoading } = usePlayerSalaries();
  const [params, setParams] = useSearchParams();
  const team = params.get('team') ?? '';
  const teams = useMemo(() => [...new Set(data.filter(p => p.teamId).map(p => p.fantasyTeam))].sort(), [data]);
  const roster = useMemo(() => data.filter(p => p.fantasyTeam === team && !p.practiceSquad)
    .map(p => ({ id: p.id, name: `${p.firstName} ${p.lastName}`, position: p.position, salary: money(p.salary2027), ppg: project2027(`${p.firstName} ${p.lastName}`, p.position, p.actualPpg, p.gamesPlayed), ppg26: p.actualPpg ?? 0, activeTag: p.franchiseTag && money(p.salary2027) <= 100, locked: (p.franchiseTag && money(p.salary2027) <= 100) || !!p.mustKeep, must: !!p.mustKeep }))
    .sort((a, b) => b.salary - a.salary), [data, team]);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  useEffect(() => { setPicked(new Set(roster.filter(r => r.locked).map(r => r.id))); }, [roster]);

  const [tagged, setTagged] = useState<Set<string>>(new Set());
  useEffect(() => { setTagged(new Set()); }, [roster]);
  const tagsUsed = roster.filter(r => r.activeTag).length + tagged.size;
  const toggleTag = (id: string) => {
    setTagged(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
    if (!tagged.has(id)) setPicked(s => new Set(s).add(id));
  };
  const kept: PlanPlayer[] = roster.filter(r => picked.has(r.id)).map(r => tagged.has(r.id) ? { ...r, salary: 100 } : r);
  const total = kept.reduce((s, p) => s + p.salary, 0);
  const status = keeperStatus(kept.length, total);
  const budget = Math.max(0, CAP_TOTAL - total);
  const diff = budget - BASELINE_DRAFT_BUDGET;
  const lineup = projectLineup(kept, budget);
  const weekly = lineup.reduce((s, x) => s + x.ppg, 0);
  const grade = gradeFor(weekly);
  const toggle = (id: string) => setPicked(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const logo = team ? getTeamLogo(team) : null;

  return (
    <Layout>
      <div className="container mx-auto px-4 py-4 lg:h-[calc(100vh-9rem)] flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-2xl md:text-3xl font-bold text-primary">Financial Planning</h1>
          <Select value={team} onValueChange={v => setParams({ team: v })}>
            <SelectTrigger className="w-64" aria-label="Select team"><SelectValue placeholder={isLoading ? 'Loading…' : 'Select your team'} /></SelectTrigger>
            <SelectContent>{teams.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
          </Select>
          {logo && <img src={logo} alt="" className="h-9 w-9 object-contain" />}
          <p className="text-xs text-muted-foreground basis-full md:basis-auto">Keep any 5 players (luxury tax over $1,000), or any 7 totaling ${'600'} or less. Baseline fall draft budget is ${BASELINE_DRAFT_BUDGET}.</p>
        </div>
        {!team ? (
          <div className="flex-1 grid place-items-center rounded-lg border-2 border-dashed text-muted-foreground p-10">Pick a team to start planning 2027.</div>
        ) : (
          <div className="flex-1 min-h-0 grid gap-3 lg:grid-cols-2">
            <section className="rounded-lg border bg-card flex flex-col min-h-0">
              <h2 className="px-3 py-2 border-b font-semibold">2026 Roster <span className="text-xs font-normal text-muted-foreground">(2027 salary · 2027 proj PPG) · Tags used {tagsUsed}/2</span></h2>
              <ul className="overflow-y-auto divide-y text-sm max-h-[60vh] lg:max-h-none">
                {roster.map(p => (
                  <li key={p.id}>
                    <label className={cn('flex items-center gap-2 px-3 py-1.5', p.locked ? 'cursor-not-allowed bg-muted/40' : 'cursor-pointer hover:bg-muted/40')}>
                      <Checkbox checked={picked.has(p.id)} disabled={p.locked} onCheckedChange={() => toggle(p.id)} aria-label={p.name} />
                      <span className="w-8 text-xs font-bold text-muted-foreground">{p.position}</span>
                      <span className="flex-1 truncate">{p.name}</span>
                      {p.activeTag ? <span className="text-[10px] rounded bg-primary text-primary-foreground px-1.5 py-0.5">Tagged</span> : (!tagged.has(p.id) && tagsUsed >= 2) ? null : (
                        <button type="button" onClick={e => { e.preventDefault(); toggleTag(p.id); }} disabled={!tagged.has(p.id) && tagsUsed >= 2}
                          aria-pressed={tagged.has(p.id)} aria-label={`Franchise tag ${p.name}`}
                          className={cn('text-[10px] rounded border px-1.5 py-0.5 font-semibold', tagged.has(p.id) ? 'bg-primary text-primary-foreground border-primary' : 'text-muted-foreground hover:border-primary disabled:opacity-30 disabled:cursor-not-allowed')}>FT</button>)}
                      {p.must && <span className="text-[10px] rounded bg-secondary text-secondary-foreground px-1 border">Must Keep</span>}
                      {p.locked && <Lock className="h-3 w-3 text-muted-foreground" />}
                      <span className="w-12 text-right tabular-nums" title={`2026 actual: ${p.ppg26.toFixed(1)}`}>{p.ppg.toFixed(1)}</span>
                      <span className="w-16 text-right tabular-nums font-semibold">{tagged.has(p.id) ? <><s className="text-muted-foreground font-normal text-xs">${p.salary}</s> $100</> : `$${p.salary}`}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </section>
            <section className="rounded-lg border bg-card flex flex-col min-h-0">
              <h2 className="px-3 py-2 border-b font-semibold">Projected 2027 Roster</h2>
              <div className="grid grid-cols-3 gap-2 p-3 text-center border-b">
                <div><div className="text-xs text-muted-foreground">Kept salary</div><div className="text-lg font-bold">${total}</div></div>
                <div><div className="text-xs text-muted-foreground">Fall draft budget</div><div className={cn('text-lg font-bold', diff >= 0 ? 'text-green-700' : 'text-destructive')}>${budget}</div>
                  <div className="text-[11px] text-muted-foreground">{diff === 0 ? 'League average' : `${diff > 0 ? '+' : '−'}$${Math.abs(diff)} vs $${BASELINE_DRAFT_BUDGET} avg`}</div></div>
                <div><div className="text-xs text-muted-foreground">Keeper rule</div><div className={cn('text-sm font-semibold', status.legal ? 'text-green-700' : 'text-destructive')}>{status.legal ? 'Legal' : 'Illegal'}</div><div className="text-[11px] text-muted-foreground">{status.message}</div></div>
              </div>
              <ul className="overflow-y-auto divide-y text-sm flex-1">
                {lineup.map((s, i) => (
                  <li key={i} className="flex items-center gap-2 px-3 py-1.5">
                    <span className="w-10 text-xs font-bold text-muted-foreground">{s.slot}</span>
                    <span className={cn('flex-1 truncate', !s.player && 'italic text-muted-foreground')}>{s.player ? `${s.player.name} (${s.player.position})` : `Fall draft pick (${Math.round(draftMultiplier(budget, lineup.filter(l => !l.player).length, kept.length) * 100)}% of replacement)`}</span>
                    <span className="w-12 text-right tabular-nums">{s.ppg.toFixed(1)}</span>
                  </li>
                ))}
                <li className="flex items-center px-3 py-2 font-bold"><span className="flex-1">Projected weekly total</span><span className="tabular-nums">{weekly.toFixed(1)}</span></li>
              </ul>
              <div className={cn('m-3 rounded-lg p-3 text-center font-display font-bold', weekly >= 130 ? 'bg-green-600 text-white' : weekly >= 125 ? 'bg-yellow-400 text-foreground' : 'bg-destructive text-destructive-foreground')}>{grade}</div>
            </section>
          </div>
        )}
      </div>
    </Layout>
  );
}
