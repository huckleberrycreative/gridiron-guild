import { useMemo, useState } from 'react';
import { Loader2, Trophy, Target, Radio, ChevronDown } from 'lucide-react';
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from '@/components/ui/collapsible';
import { Layout } from '@/components/layout/Layout';
import { getTeamLogo } from '@/components/TeamLogo';
import { useActiveSeasonStandings } from '@/hooks/useLeagueData';
import { useWeeklyScores } from '@/hooks/useWeeklyScores';
import { useProjectedScores } from '@/hooks/useProjectedScores';
import { isInactiveTeam } from '@/lib/inactiveTeams';
import { GOVERNORS } from '@/data/leagueHistory';
import { cn } from '@/lib/utils';
import { ChampionshipRace, type Finalist } from '@/components/playoffs/ChampionshipRace';
import {
  HISTORIC_TARGET, applyRule, finalProjection, mathematicallyEliminated, neededSecondWeek, playoffRule, raceStandings, rollingPairAverage,
  roundRange, simulateOdds, toiletRule, type Rule, type SimTeam,
} from '@/lib/livePlayoffs';

type Wk = 14 | 15 | 16 | 17;
type Cell = { score: number; final: boolean; projected?: number };
const RULE_LABEL: Record<Rule, string> = { best: 'Keeps best week', average: 'Averages both weeks', lowest: 'Keeps lowest week' };
const f1 = (n: number) => n.toFixed(1);
const pct = (n: number) => (n > 0 && n < 0.01 ? '<1%' : `${Math.round(n * 100)}%`);

const MODES = {
  playoff: { title: 'The Actual Playoffs', first: 1, count: 5, ruleFor: playoffRule, final: 'Championship', winner: 'Champion',
    intro: 'Weeks 14–15 semifinal: seeds 1–2 keep their best week, seeds 3–4 average, seed 5 keeps their lowest. The top two scores advance to the Weeks 16–17 Championship, decided by total points across both weeks.' },
  toilet: { title: 'The Toilet Bowl, Sponsored by Ruggable™', first: 6, count: 4, ruleFor: toiletRule, final: 'Toilet Bowl Final', winner: 'Toilet Bowl Winner',
    intro: 'Live Weeks 14–15 consolation round: seeds 6–7 keep their best week and seeds 8–9 average. The top two scores advance to the Weeks 16–17 Toilet Bowl Final.' },
};

function Logo({ name, size = 'h-7 w-7' }: { name: string; size?: string }) {
  const src = getTeamLogo(name);
  return src ? <img src={src} alt="" className={cn(size, 'object-contain shrink-0')} /> : <div className={cn(size, 'rounded-full bg-muted shrink-0')} />;
}

function Slot({ week, cell, projected }: { week: number; cell?: Cell; projected?: number }) {
  return (
    <div className={cn('rounded border px-2 py-1 text-center', cell?.final ? 'bg-card' : cell ? 'border-amber-500 bg-amber-50' : 'border-dashed bg-muted/40')}>
      <div className="text-[10px] uppercase tracking-wide text-muted-foreground flex items-center justify-center gap-1">
        Wk {week}{cell && !cell.final && <><Radio className="h-3 w-3 text-amber-600" />Live</>}
      </div>
      <div className="font-bold tabular-nums">{cell ? f1(cell.score) : '—'}</div>
      {projected != null && (
        <div className="text-[10px] text-muted-foreground tabular-nums whitespace-nowrap">
          Proj. <span className="font-semibold text-foreground">{f1(projected)}</span>
        </div>
      )}
    </div>
  );
}

const govShort = (team: string) => GOVERNORS.find(g => g.currentTeam === team)?.short ?? team;

/** Loading-bar tracker: fills toward a Week 15 score to beat, red → orange → yellow → green. */
function ToBeatBar({ label, target, value }: { label: string; target: number; value: number }) {
  const ratio = target > 0 ? value / target : 1;
  const tone = ratio >= 1 ? 'bg-green-600' : ratio >= 0.75 ? 'bg-yellow-400' : ratio >= 0.4 ? 'bg-orange-500' : 'bg-red-600';
  const MARK = 80; // target sits at 80% of the track, leaving room to exceed it
  const width = Math.min(100, Math.max(value > 0 ? 2 : 0, ratio * MARK));
  return (
    <div data-testid="to-beat-bar">
      <div className="flex items-baseline justify-between text-xs">
        <span className="font-bold uppercase tracking-wide">{label}</span>
        <span className="text-muted-foreground tabular-nums">
          <b className="text-foreground">{f1(value)}</b> scored · {ratio >= 1 ? <b className="text-green-700">ahead by {f1(value - target)}</b> : <>needs <b className="text-foreground">{f1(target - value)}</b> more</>}
        </span>
      </div>
      <div className="relative mt-1 h-5 rounded-full bg-muted border overflow-hidden" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={Number(f1(target))} aria-valuenow={Number(f1(value))}>
        <div className={cn('h-full rounded-full transition-all duration-700', tone)} style={{ width: `${width}%` }} />
        <div className="absolute inset-y-0 w-0.5 bg-foreground" style={{ left: `${MARK}%` }} />
      </div>
      <div className="relative h-4 text-[11px] font-semibold tabular-nums">
        <span className="absolute left-0 text-muted-foreground">0</span>
        <span className="absolute -translate-x-1/2" style={{ left: `${MARK}%` }}>{f1(target)}</span>
      </div>
    </div>
  );
}

type RaceLane = { id: string; seed: number; name: string; rule: Rule; w14: number; live: number; liveProj?: number; current: number; projected: number; odds: number };
const GLORY = 90; // finish line sits at 90% of the track

/** Horse-race view of the teams still fighting for the last final spot. */
function HorseRace({ lanes, finish }: { lanes: RaceLane[]; finish: number }) {
  const leader = lanes[0];
  return (
    <div className="rounded-lg border-2 border-border bg-card p-3 sm:p-4" data-testid="horse-race">
      <div className="relative h-6 text-xs font-black uppercase tracking-widest">
        <span className="absolute left-0 text-muted-foreground font-semibold">Start</span>
        <span className="absolute -translate-x-1/2 whitespace-nowrap text-primary" style={{ left: `${GLORY}%` }}>🏁 Glory</span>
      </div>
      <div className="space-y-4">
        {lanes.map((l, i) => {
          const pos = Math.min(100, (l.current / finish) * GLORY);
          return (
            <div key={l.id} data-testid="race-lane">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-muted-foreground w-6">#{l.seed}</span>
                <Logo name={l.name} size="h-6 w-6" />
                <div className="min-w-0 flex-1">
                  <div className="font-semibold truncate">{l.name}</div>
                  <div className="text-xs text-muted-foreground">{l.rule === 'average' ? `Anything over ${f1(l.w14)} gets averaged with ${f1(l.w14)}` : 'Every Week 15 point counts in full'}</div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] uppercase text-muted-foreground">{l.current === leader.current ? (lanes.filter(x => x.current === leader.current).length > 1 ? 'Tied' : 'Leading') : `Back ${f1(leader.current - l.current)}`}</div>
                  <div className="text-lg font-bold tabular-nums">{f1(l.current)}</div>
                </div>
              </div>
              <div className="relative mt-1 h-12 rounded-md border bg-green-50 overflow-hidden" role="img" aria-label={`${l.name} at ${f1(l.current)} of ${f1(finish)}`}>
                <div className="absolute inset-x-0 top-1/2 border-t-2 border-dashed border-green-700/30" />
                <div className="absolute inset-y-0 w-2.5" style={{ left: `${GLORY}%`, background: 'repeating-conic-gradient(#111 0 25%, #fff 0 50%) 0 0 / 10px 10px' }} />
                <div className="absolute top-1/2 -translate-x-full -translate-y-1/2 transition-all duration-700" style={{ left: `max(2.25rem, ${pos}%)` }}>
                  <span className="block text-3xl leading-none -scale-x-100">🏇</span>
                </div>
              </div>
              <div className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-muted-foreground">
                <span>Wk 15 score: <b className="text-foreground">{f1(l.live)}</b>{l.liveProj != null && <> (proj. {f1(l.liveProj)})</>}{l.rule === 'average' && l.live > l.w14 && <> → averaged to <b className="text-foreground">{f1(l.current)}</b></>}</span>
                <span>Projected finish: <b className="text-foreground">{f1(l.projected)}</b></span>
                <span>Odds to reach the final: <b className="text-foreground">{pct(l.odds)}</b></span>
              </div>
            </div>
          );
        })}
      </div>
      <div className="relative mt-2 h-4 text-[11px] font-semibold tabular-nums">
        <span className="absolute left-0 text-muted-foreground">0</span>
        <span className="absolute -translate-x-1/2" style={{ left: `${GLORY}%` }}>{f1(finish)}</span>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">Every horse starts at 0 and runs on its Week 15 points. Once the Harambes or Guppies pass their Week 14 score, the extra is averaged with it, so they slow down. The Glory line is the projected winning mark.</p>
    </div>
  );
}

export function ToiletBowlLive() { return <LivePlayoffs mode="toilet" />; }

export default function LivePlayoffs({ mode = 'playoff' }: { mode?: 'playoff' | 'toilet' }) {
  const [historyOpen, setHistoryOpen] = useState(false);
  const M = MODES[mode];
  const standings = useActiveSeasonStandings();
  const weekly = useWeeklyScores();
  const proj = useProjectedScores();
  const loading = standings.isLoading || weekly.isLoading || proj.isLoading;

  const model = useMemo(() => {
    const active = (standings.data ?? []).filter(t => !isInactiveTeam(t.name)).sort((a, b) => a.rank - b.rank);
    const seeds = active.slice(M.first - 1, M.first - 1 + M.count);
    const all = weekly.data ?? [];
    const teams = seeds.map((t, i) => {
      const seed = M.first + i, rule = M.ruleFor(seed);
      const reg = all.filter(s => s.teamId === t.id && s.week <= 13);
      const scores = reg.map(s => s.score);
      const mean = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 120;
      const sd = scores.length > 1 ? Math.sqrt(scores.reduce((a, b) => a + (b - mean) ** 2, 0) / (scores.length - 1)) : 18;
      const known: Partial<Record<Wk, Cell>> = {};
      ([14, 15, 16, 17] as Wk[]).forEach(w => {
        const fin = all.find(s => s.teamId === t.id && s.week === w);
        const p = proj.data?.find(s => s.teamId === t.id && s.week === w);
        if (fin) known[w] = { score: fin.score, final: true };
        else if (p && p.live != null) known[w] = { score: p.live, final: false, projected: p.projected };
      });
      const projectedWeek14 = proj.data?.find(s => s.teamId === t.id && s.week === 14)?.projected;
      return { team: t, seed, rule, mean, sd, known, projectedWeek14, pairAvg: rollingPairAverage(reg, rule) };
    });
    const odds = teams.length >= 2 ? simulateOdds(teams.map((t): SimTeam => ({ id: t.team.id, rule: t.rule, mean: t.mean, sd: t.sd, known: t.known }))) : [];
    const w14Done = teams.length > 0 && teams.every(t => t.known[14]?.final);
    const roundDone = w14Done && teams.every(t => t.known[15]?.final);
    const ranges = teams.map(t => (w14Done ? roundRange(t.rule, t.known[14]!.score) : [0, Infinity] as [number, number]));
    const rows = teams.map((t, i) => {
      const w14 = t.known[14]?.score, w15 = t.known[15]?.score;
      const current = roundDone ? applyRule(t.rule, w14!, w15!) : w14Done ? applyRule(t.rule, w14!, t.mean) : null;
      // Projected cut line: 2nd-best expected round score among the other teams.
      const others = teams.filter((_, j) => j !== i).map(o => (o.known[14] ? applyRule(o.rule, o.known[14].score, o.known[15]?.final ? o.known[15].score : o.mean) : o.pairAvg ?? o.mean)).sort((a, b) => b - a);
      const cut = others[1] ?? 0;
      return {
        ...t, current, odds: odds[i],
        eliminated: roundDone ? false : w14Done && mathematicallyEliminated(ranges, i),
        needTarget: w14Done && !roundDone ? neededSecondWeek(t.rule, w14!, HISTORIC_TARGET) : null,
        needCut: w14Done && !roundDone ? neededSecondWeek(t.rule, w14!, cut) : null,
        cut,
        // Week 15 score an averaging seed needs to pass each "best week" seed's current round score.
        toBeat: mode === 'playoff' && w14Done && !roundDone && t.rule === 'average'
          ? teams.filter(o => o.rule === 'best').map(o => ({
              id: o.team.id, name: govShort(o.team.name),
              target: neededSecondWeek('average', w14!, applyRule('best', o.known[14]!.score, o.known[15]?.score ?? 0)) ?? 0,
            })).sort((a, b) => a.target - b.target)
          : [],
      };
    });
    if (roundDone) {
      const order = [...rows].sort((a, b) => (b.current ?? 0) - (a.current ?? 0));
      rows.forEach(r => { r.eliminated = !order.slice(0, 2).includes(r); });
    }
    const finalists = roundDone ? rows.filter(r => !r.eliminated).sort((a, b) => a.seed - b.seed) : [];
    return { rows, roundDone, w14Done, finalists };
  }, [standings.data, weekly.data, proj.data, M, mode]);

  const { rows, roundDone, w14Done, finalists } = model;
  const week2 = mode === 'playoff' && w14Done && !roundDone;
  // Toilet Bowl, week two: the team with the best banked score is in the final; the rest race for the other spot.
  const toiletWeek2 = mode === 'toilet' && w14Done && !roundDone;
  const floor = (r: (typeof rows)[number]) => roundRange(r.rule, r.known[14]!.score)[0];
  const clinched = toiletWeek2 ? [...rows].sort((a, b) => floor(b) - floor(a))[0] : null;
  const race = useMemo(() => {
    if (!toiletWeek2) return null;
    const racers = rows.filter(r => r !== clinched);
    const { lanes, finish } = raceStandings(racers.map(r => ({
      id: r.team.id, rule: r.rule, w14: r.known[14]!.score, live: r.known[15]?.score ?? 0, projected: r.known[15]?.projected ?? r.mean,
    })));
    return { finish, lanes: lanes.map((l): RaceLane => {
      const r = racers.find(x => x.team.id === l.id)!;
      return { ...l, seed: r.seed, name: r.team.name, rule: r.rule, w14: r.known[14]!.score, live: r.known[15]?.score ?? 0, liveProj: r.known[15]?.projected, odds: r.odds?.advance ?? 0 };
    }) };
  }, [rows, clinched, toiletWeek2]);
  const rip = (r: { eliminated: boolean }) => mode === 'playoff' && r.eliminated;
  const finalTotals = finalists.map(f => (f.known[16]?.score ?? 0) + (f.known[17]?.score ?? 0));
  const finalDone = finalists.length === 2 && finalists.every(f => f.known[16]?.final && f.known[17]?.final);
  const champ = finalDone ? finalists[finalTotals[0] >= finalTotals[1] ? 0 : 1] : null;
  // The championship race uses Week 17 only; its adjusted ESPN line already reflects Week 16.
  const raceFinalists = finalists.length === 2 ? finalists.map((f): Finalist => {
    const weeks = ([17] as Wk[]).map(w => {
      const cell = f.known[w];
      const espn = cell?.projected ?? proj.data?.find(p => p.teamId === f.team.id && p.week === w)?.projected;
      return { week: w, score: cell ? cell.score : null, final: !!cell?.final, projected: espn };
    });
    const p = finalProjection(weeks, f.mean);
    const win = finalDone ? (champ === f ? 1 : 0) : f.odds?.win ?? 0.5;
    return {
      id: f.team.id, seed: f.seed, name: f.team.name, short: mode === 'toilet' ? (f.team.name === 'Queen City Harambes' ? 'Bill' : f.team.name === 'Nashville Kats' ? 'Jackson' : govShort(f.team.name)) : govShort(f.team.name), total: p.total, week17Projection: weeks.find(w => w.week === 17)?.projected ?? f.mean, win,
      weeks: weeks.map((w, i) => ({ week: w.week, score: w.score, final: w.final, projected: p.expected[i], espn: w.projected != null })),
    };
  }) as [Finalist, Finalist] : null;

  return (
    <Layout>
      <div className="container mx-auto px-4 py-10 max-w-6xl">
        <h1 className="font-display text-3xl md:text-4xl font-bold text-primary">{M.title}</h1>
        <p className="mt-2 text-muted-foreground max-w-3xl">{M.intro}</p>
        <div className="mt-4 inline-flex items-center gap-2 rounded-full border-2 border-primary px-4 py-1.5 text-sm font-semibold">
          <Target className="h-4 w-4 text-primary" />Historic target to advance: {f1(HISTORIC_TARGET)}
        </div>

        {!loading && raceFinalists && (
          <section aria-label={mode === 'toilet' ? 'Toilet Bowl championship race' : 'Championship race'} className="mt-8">
            <h2 className="font-display text-xl font-bold mb-2">{mode === 'toilet' ? 'The RUGGABLES Race to Fantasy Glory' : 'The Race to Fantasy Glory'} · Week 17</h2>
            <ChampionshipRace finalists={raceFinalists} done={finalDone} rug={mode === 'toilet'} />
          </section>
        )}
        {loading ? <div className="py-20 flex justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div> : (
          <Collapsible open={raceFinalists ? historyOpen : true} onOpenChange={setHistoryOpen} className={raceFinalists ? 'mt-8' : undefined}>
            {raceFinalists && <CollapsibleTrigger className="flex w-full items-center justify-between rounded-lg border bg-card px-4 py-3 text-left font-display text-xl font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              How We Got Here
              <ChevronDown className={cn('h-5 w-5 transition-transform', historyOpen && 'rotate-180')} aria-hidden="true" />
            </CollapsibleTrigger>}
            <CollapsibleContent>
          <div className={cn('grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] items-center', raceFinalists ? 'mt-3' : 'mt-8')}>
            <section aria-label="Weeks 14–15">
              <h2 className="font-display text-xl font-bold mb-2">{race ? 'The Race to Glory · Weeks 14–15' : 'Round 1 · Weeks 14–15'}</h2>
              <div className="space-y-3 border-r-0 lg:border-r-4 lg:border-primary/30 lg:pr-4">
                {race ? <HorseRace lanes={race.lanes} finish={race.finish} /> : rows.map(r => (
                  <div key={r.team.id} className={cn('relative rounded-lg border-2 p-3',
                    r.eliminated ? 'border-destructive/40 bg-destructive/5 opacity-70' : roundDone ? 'border-green-600 bg-green-50' : 'border-border bg-card')}>
                    {rip(r) && (
                      <div className="absolute inset-0 z-10 flex flex-col items-center justify-center pointer-events-none" data-testid="rip">
                        <span className="text-7xl leading-none drop-shadow-lg" role="img" aria-label="Gravestone">🪦</span>
                        <span className="mt-1 rounded bg-foreground px-3 py-0.5 font-display text-lg font-black tracking-[0.3em] text-background">RIP</span>
                      </div>
                    )}
                    <div className={cn(rip(r) && 'line-through decoration-destructive decoration-2 grayscale')}>
                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                      <span className="text-xs font-bold text-muted-foreground w-6">#{r.seed}</span>
                      <Logo name={r.team.name} />
                      <div className="min-w-0 flex-1 basis-[calc(100%-5rem)] sm:basis-auto">
                        <div className="font-semibold truncate">{r.team.name}</div>
                        <div className="text-xs text-muted-foreground">{RULE_LABEL[r.rule]}</div>
                      </div>
                      {week2 && r.rule === 'best' ? (
                        <div className="flex gap-1 shrink-0">
                          <div className="rounded border-2 border-green-600 bg-green-50 px-3 py-1 text-center">
                            <div className="text-[10px] uppercase tracking-wide text-green-800 font-semibold whitespace-nowrap">In the clubhouse with</div>
                            <div className="text-lg font-bold tabular-nums">{f1(r.known[14]!.score)}</div>
                          </div>
                          <div className="w-20"><Slot week={15} cell={r.known[15]} projected={r.known[15]?.projected} /></div>
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-1 w-32 shrink-0"><Slot week={14} cell={r.known[14]} projected={r.projectedWeek14} /><Slot week={15} cell={r.known[15]} projected={week2 ? r.known[15]?.projected : undefined} /></div>
                      )}
                      <div className="w-16 text-right">
                        <div className="text-[10px] uppercase text-muted-foreground">{roundDone ? 'Final' : w14Done ? 'Proj.' : 'Avg'}</div>
                        <div className="text-lg font-bold tabular-nums">{r.current != null ? f1(r.current) : r.pairAvg != null ? f1(r.pairAvg) : '—'}</div>
                      </div>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground pl-8">
                      <span>Season 2-week avg ({RULE_LABEL[r.rule].toLowerCase()}): <b className="text-foreground">{r.pairAvg != null ? f1(r.pairAvg) : '—'}</b></span>
                      {r.eliminated ? <span className="font-bold text-destructive uppercase">Eliminated</span> : roundDone ? <span className="font-bold text-green-700 uppercase">Advances</span> : <>
                        {w14Done && <span>Needs in Wk 15 to pass projected cut ({f1(r.cut)}): <b className="text-foreground">{r.needCut == null ? 'can’t raise score' : r.needCut === 0 ? 'already clear' : f1(r.needCut)}</b></span>}
                        {w14Done && <span>For {f1(HISTORIC_TARGET)}: <b className="text-foreground">{r.needTarget == null ? 'out of reach' : r.needTarget === 0 ? 'already there' : f1(r.needTarget)}</b></span>}
                        <span>Odds to advance: <b className="text-foreground">{pct(r.odds?.advance ?? 0)}</b></span>
                      </>}
                    </div>
                    {r.toBeat.length > 0 && !r.eliminated && (
                      <div className="mt-3 space-y-2 pl-8">
                        {r.toBeat.map(b => <ToBeatBar key={b.id} label={`To Beat ${b.name}`} target={b.target} value={r.known[15]?.score ?? 0} />)}
                      </div>
                    )}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section aria-label="Weeks 16–17">
              <h2 className="font-display text-xl font-bold mb-2">{M.final} · Weeks 16–17</h2>
              <div className="space-y-3">
                {clinched && (
                  <div className="rounded-lg border-2 border-green-600 bg-green-50 p-3" data-testid="clinched">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-muted-foreground">#{clinched.seed}</span><Logo name={clinched.team.name} />
                      <span className="font-semibold truncate flex-1">{clinched.team.name}</span>
                      <span className="text-[10px] font-bold uppercase tracking-wide text-green-800">In the final</span>
                    </div>
                    <div className="mt-2 flex gap-1">
                      <div className="flex-1 rounded border-2 border-green-600 bg-card px-3 py-1 text-center">
                        <div className="text-[10px] uppercase tracking-wide text-green-800 font-semibold">In the clubhouse with</div>
                        <div className="text-lg font-bold tabular-nums">{f1(clinched.known[14]!.score)}</div>
                      </div>
                      <div className="w-24"><Slot week={15} cell={clinched.known[15]} projected={clinched.known[15]?.projected} /></div>
                    </div>
                  </div>
                )}
                {(finalists.length ? finalists : clinched ? [null] : [null, null]).map((f, i) => (
                  <div key={f?.team.id ?? i} className={cn('rounded-lg border-2 p-3', champ && f === champ ? 'border-green-600 bg-green-50' : 'border-border bg-card')}>
                    {f ? <>
                      <div className="flex items-center gap-2"><span className="text-xs font-bold text-muted-foreground">#{f.seed}</span><Logo name={f.team.name} /><span className="font-semibold truncate flex-1">{f.team.name}</span>{champ === f && <Trophy className="h-5 w-5 text-green-700" />}</div>
                      <div className="mt-2 grid grid-cols-3 gap-1"><Slot week={16} cell={f.known[16]} /><Slot week={17} cell={f.known[17]} />
                        <div className="rounded border px-2 py-1 text-center bg-primary text-primary-foreground"><div className="text-[10px] uppercase">Total</div><div className="font-bold tabular-nums">{f1(finalTotals[i])}</div></div>
                      </div>
                      {!finalDone && <div className="mt-1 text-xs text-muted-foreground">Title odds: <b className="text-foreground">{pct(f.odds?.win ?? 0)}</b></div>}
                    </> : <div className="py-6 text-center text-sm text-muted-foreground">{clinched ? 'Awaiting the winner of the Race to Glory' : <>Awaiting Round 1 winner{rows.length ? '' : 's'}</>}</div>}
                  </div>
                ))}
                {!finalists.length && rows.length > 0 && (
                  <div className="rounded-lg border p-3 text-xs text-muted-foreground">
                    <div className="font-semibold text-foreground mb-1">Title odds</div>
                    {[...rows].sort((a, b) => (b.odds?.win ?? 0) - (a.odds?.win ?? 0)).map(r => <div key={r.team.id} className="flex justify-between"><span>{r.team.name}</span><b className="text-foreground">{pct(r.odds?.win ?? 0)}</b></div>)}
                  </div>
                )}
                <div className="rounded-xl bg-primary p-5 text-center text-primary-foreground">
                  <Trophy className="mx-auto h-8 w-8" />
                  <div className="mt-1 text-xs uppercase tracking-widest opacity-80">{M.winner}</div>
                  <div className="font-display text-2xl font-bold mt-1">{champ ? champ.team.name : 'TBD'}</div>
                </div>
              </div>
            </section>
          </div>
            </CollapsibleContent>
          </Collapsible>
        )}
        <p className="mt-6 text-xs text-muted-foreground">Scores update with each ESPN refresh; amber slots are live, in-progress weeks. Odds come from 5,000 simulations using each team’s regular-season scoring average and spread.</p>
      </div>
    </Layout>
  );
}
