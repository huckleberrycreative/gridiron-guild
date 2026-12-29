import { Radio, Trophy } from 'lucide-react';
import forrestersRunner from '@/assets/playoffs/runner-forresters.webp.asset.json';
import brockPartyRunner from '@/assets/playoffs/runner-brock-party.webp.asset.json';
import harambesRunner from '@/assets/playoffs/runner-harambes.webp.asset.json';
import katsRunner from '@/assets/playoffs/runner-kats.webp.asset.json';
import hobartRugs from '@/assets/playoffs/hobart-rug-pile.webp.asset.json';
import { getTeamLogo } from '@/components/TeamLogo';
import { cn } from '@/lib/utils';
import { finalFinishLine } from '@/lib/livePlayoffs';

const FINISH_AT = 84; // finish line sits at 84% of the track, leaving room to run through it
const TEAM_ART: Record<string, { runner: string; color: string }> = {
  'Sylvan Park Forresters': { runner: forrestersRunner.url, color: '#1f5132' },
  'Austin Area Brock Party': { runner: brockPartyRunner.url, color: '#c81e1e' },
  'Queen City Harambes': { runner: harambesRunner.url, color: '#c75b13' },
  'Nashville Kats': { runner: katsRunner.url, color: '#164e91' },
};
const art = (name: string) => TEAM_ART[name] ?? { runner: getTeamLogo(name) ?? '', color: 'hsl(var(--primary))' };
const f1 = (n: number) => n.toFixed(1);
const at = (points: number, finishLine: number) => Math.min(100, Math.max(0, (points / finishLine) * FINISH_AT));

export type RaceWeek = { week: number; score: number | null; final: boolean; projected: number; espn: boolean };
export type Finalist = { id: string; seed: number; name: string; short: string; weeks: RaceWeek[]; total: number; projectedTotal: number; win: number };

const confidence = (p: number) => (p >= 0.95 ? 'Almost certain' : p >= 0.8 ? 'Very likely' : p >= 0.65 ? 'Likely' : p >= 0.55 ? 'Leaning' : 'Toss-up');

/** Election-night style needle: far left = first finalist certain, far right = second finalist certain. */
function WinNeedle({ a, b, decided }: { a: Finalist; b: Finalist; decided: boolean }) {
  const pB = b.win, lead = pB >= 0.5 ? b : a, p = Math.max(pB, 1 - pB);
  const angle = -90 + pB * 180;
  const arc = (from: number, to: number) => {
    const pt = (t: number) => { const r = Math.PI * (1 - t); return `${100 + 80 * Math.cos(r)} ${100 - 80 * Math.sin(r)}`; };
    return `M ${pt(from)} A 80 80 0 0 1 ${pt(to)}`;
  };
  const bands = [0, 1, 2, 3, 4, 5, 6, 7];
  return (
    <div className="rounded-lg border-2 border-border bg-card p-4" data-testid="win-needle">
      <div className="text-center text-xs font-bold uppercase tracking-widest text-muted-foreground">Chance of winning the title</div>
      <div className="mx-auto mt-1 w-full max-w-sm">
        <svg viewBox="0 0 200 112" className="w-full" role="img" aria-label={`${a.name} ${Math.round(a.win * 100)}%, ${b.name} ${Math.round(b.win * 100)}%`}>
          {bands.map(i => {
            const left = i < 4, depth = left ? 4 - i : i - 3; // 1 (toss-up) … 4 (certain)
            return <path key={i} d={arc(i / 8 + 0.004, (i + 1) / 8 - 0.004)} fill="none" strokeWidth="20" stroke={art(left ? a.name : b.name).color} opacity={0.25 + depth * 0.1875} />;
          })}
          <line x1="100" y1="8" x2="100" y2="32" stroke="hsl(var(--foreground))" strokeWidth="1" strokeDasharray="2 2" />
          <g style={{ transform: `rotate(${angle}deg)`, transformOrigin: '100px 100px', transition: 'transform 900ms cubic-bezier(.3,1.4,.5,1)' }}>
            <g className={cn(!decided && 'needle-jitter')} style={{ transformOrigin: '100px 100px' }}>
              <polygon points="97,100 103,100 100,14" fill="hsl(var(--foreground))" />
            </g>
          </g>
          <circle cx="100" cy="100" r="7" fill="hsl(var(--foreground))" />
        </svg>
        <div className="flex justify-between text-xs font-bold uppercase tracking-wide">
          <span style={{ color: art(a.name).color }}>{a.short} <span className="tabular-nums">{Math.round(a.win * 100)}%</span></span>
          <span className="text-muted-foreground">50/50</span>
          <span style={{ color: art(b.name).color }}><span className="tabular-nums">{Math.round(b.win * 100)}%</span> {b.short}</span>
        </div>
      </div>
      <div className="mt-3 text-center">
        <div className="font-display text-2xl font-bold" style={{ color: art(lead.name).color }}>{decided ? `${lead.name} win it all` : `${confidence(p)}: ${lead.name}`}</div>
        {!decided && <div className="text-sm text-muted-foreground"><b className="text-foreground tabular-nums">{Math.round(p * 100)}%</b> chance right now · moves with every ESPN refresh</div>}
      </div>
    </div>
  );
}

function Lane({ f, leaderTotal, done, finishLine, rug = false }: { f: Finalist; leaderTotal: number; done: boolean; finishLine: number; rug?: boolean }) {
  const { runner, color } = art(f.name);
  const live = f.weeks.find(w => !w.final && (w.score ?? 0) > 0);
  const openWeek = f.weeks.find(w => !w.final);
  const marks = [
    ...(openWeek && openWeek.week === f.weeks[0].week ? [{ key: 'wk', label: `Wk ${openWeek.week} proj`, value: openWeek.projected, top: true }] : []),
    ...(!done ? [{ key: 'fin', label: 'Proj. finish', value: f.projectedTotal, top: false }] : []),
  ];
  return (
    <div data-testid="final-lane">
      <div className="flex items-center gap-2">
        <span className="text-xs font-bold text-muted-foreground w-6">#{f.seed}</span>
        <img src={getTeamLogo(f.name) ?? ''} alt="" className="h-7 w-7 object-contain shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="font-semibold truncate">{f.name}</div>
          {rug && <div className="text-xs font-bold" style={{ color }}>{f.short}</div>}
          <div className="text-xs text-muted-foreground flex flex-wrap gap-x-3">
            {f.weeks.map(w => (
              <span key={w.week} className="whitespace-nowrap">Wk {w.week}: <b className="text-foreground tabular-nums">{w.score != null ? f1(w.score) : '—'}</b>
                {w.final ? ' final' : <> · {w.espn ? 'ESPN proj.' : 'est.'} <b className="text-foreground tabular-nums">{f1(w.projected)}</b></>}</span>
            ))}
          </div>
        </div>
        <div className="text-right shrink-0">
          <div className="text-[10px] uppercase text-muted-foreground flex items-center justify-end gap-1">
            {live && <Radio className="h-3 w-3 text-amber-600" />}{f.total >= leaderTotal ? (done ? 'Champion' : 'Total') : `Back ${f1(leaderTotal - f.total)}`}
          </div>
          <div className="text-2xl font-bold tabular-nums" data-testid="final-total">{f1(f.total)}</div>
        </div>
      </div>
      <div className="relative mt-1 h-24 sm:h-28 rounded-md overflow-hidden border" style={{ background: rug ? 'repeating-linear-gradient(0deg, #153e48 0px, #153e48 3px, #1c4c55 3px, #1c4c55 6px)' : '#b8452f' }}
        role="img" aria-label={`${f.name} at ${f1(f.total)} of ${f1(finishLine)}, projected to finish at ${f1(f.projectedTotal)}`}>
        <div className="absolute inset-x-0 top-1.5 border-t-2 border-white/70" /><div className="absolute inset-x-0 bottom-1.5 border-t-2 border-white/70" />
        {[100, 200].filter(v => v < finishLine).map(v => <div key={v} className="absolute inset-y-0 border-l border-dashed border-white/40" style={{ left: `${at(v, finishLine)}%` }} />)}
        <div className="absolute inset-y-0 w-3" style={{ left: `${FINISH_AT}%`, background: 'repeating-conic-gradient(#111 0 25%, #fff 0 50%) 0 0 / 12px 12px' }} />
        {marks.map(m => (
          <div key={m.key} className="absolute inset-y-0 z-10" style={{ left: `${at(m.value, finishLine)}%` }} data-testid="projection-marker">
            <div className="absolute inset-y-0 border-l-2 border-dashed border-yellow-300" />
            <span className={cn('absolute -translate-x-1/2 whitespace-nowrap rounded bg-yellow-300 px-1 text-[10px] font-bold leading-4 text-black tabular-nums', m.top ? 'top-0' : 'bottom-0')}>{m.label} {f1(m.value)}</span>
          </div>
        ))}
        <div className="absolute bottom-1 z-20 -translate-x-full transition-[left] duration-1000 ease-out" style={{ left: `max(4.5rem, ${at(f.total, finishLine)}%)` }}>
          <img src={runner} alt={`${f.short} running`} className={cn('h-[4.5rem] sm:h-24 w-auto drop-shadow-md', !done && 'runner-stride')} data-testid="runner" />
        </div>
        <div className="absolute left-0 inset-y-0 w-1" style={{ background: color }} />
      </div>
    </div>
  );
}

/** Weeks 16–17 championship as a foot race to Fantasy Glory, with an election-night win needle. */
export function ChampionshipRace({ finalists, done, rug = false }: { finalists: [Finalist, Finalist]; done: boolean; rug?: boolean }) {
  const [a, b] = finalists;
  const leaderTotal = Math.max(a.total, b.total);
  const finishLine = finalFinishLine(finalists.map(f => f.projectedTotal));
  const estimated = finalists.some(f => f.weeks.some(w => !w.final && !w.espn));
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,2fr)] items-start" data-testid="championship-race">
      <div className={cn('rounded-lg border-2 p-3 sm:p-4', rug ? 'border-[#a56837] bg-[#efe1c7] shadow-lg' : 'border-border bg-card')} data-testid={rug ? 'ruggables-rug' : undefined}
        style={rug ? { borderWidth: '10px', borderStyle: 'double', backgroundImage: 'repeating-linear-gradient(45deg, transparent 0 8px, #a5683710 8px 10px)' } : undefined}>
        {rug && <div className="mb-3 text-center"><div className="font-display text-3xl sm:text-4xl font-black tracking-[0.15em] text-[#153e48]">RUGGABLES</div><div className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#815431]">The Toilet Bowl · Weeks 16–17</div></div>}
        <div className="relative h-6 text-xs font-black uppercase tracking-widest">
          <span className="absolute left-0 text-muted-foreground font-semibold">Start</span>
          <span className="absolute -translate-x-1/2 whitespace-nowrap text-primary" style={{ left: `${FINISH_AT}%` }}>🏁 Fantasy Glory</span>
        </div>
        <div className="space-y-4">{finalists.map(f => <Lane key={f.id} f={f} leaderTotal={leaderTotal} done={done} finishLine={finishLine} rug={rug} />)}</div>
        <div className="relative mt-1 h-4 text-[11px] font-semibold tabular-nums">
          {[0, ...[100, 200].filter(v => v < finishLine), finishLine].map(v => <span key={v} className={cn('absolute', v ? '-translate-x-1/2' : 'text-muted-foreground')} style={{ left: `${at(v, finishLine)}%` }}>{v === finishLine ? f1(v) : v}</span>)}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Each runner moves one step per point scored across Weeks 16 and 17. Yellow flags mark where ESPN projects them to be; the runner shows the real score as it comes in. Fantasy Glory sits 20 points above the higher projected finish.
          {estimated && ' Until ESPN posts a Week 17 projection, that week uses each team’s season average.'}
        </p>
      </div>
      <div className="space-y-3">
        <WinNeedle a={a} b={b} decided={done} />
        {rug && <figure className="rounded-lg border border-[#c9ad7f] bg-[#f7efdf] p-3 text-center" data-testid="hobart-rugs"><img src={hobartRugs.url} alt="Hobart sitting on a pile of rugs, crying" className="mx-auto h-48 sm:h-56 w-auto object-contain" /><figcaption className="font-display text-lg font-bold text-[#815431]">Hobart · On the sidelines</figcaption></figure>}
        {done && <div className="rounded-xl bg-primary p-4 text-center text-primary-foreground"><Trophy className="mx-auto h-7 w-7" /><div className="font-display text-xl font-bold mt-1">{(a.total >= b.total ? a : b).name}</div><div className="text-xs uppercase tracking-widest opacity-80">{rug ? '2026 Toilet Bowl Winner' : '2026 Champion'}</div></div>}
      </div>
    </div>
  );
}
