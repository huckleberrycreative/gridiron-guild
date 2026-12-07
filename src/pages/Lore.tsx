import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Trophy, Check, X, ListOrdered, HeartCrack } from 'lucide-react';
import { STATIC_HISTORY, governor, ordinal, type SeasonRow } from '@/lib/leagueHistory';

const f1 = (n: number) => n.toFixed(1);

interface SeasonView {
  year: number;
  note?: string;
  rows: SeasonRow[];
  seeds: SeasonRow[];
  champion: SeasonRow;
  runnerUp: SeasonRow;
  regularLeader: SeasonRow;
  /** Non-finalists whose Weeks 16–17 total beat the champion's. */
  heartbreaks: SeasonRow[];
  summary: string;
}

function buildViews(): SeasonView[] {
  return STATIC_HISTORY.seasons
    .filter((s) => !s.inProgress)
    .map((s) => {
      const rows = STATIC_HISTORY.rows.filter((r) => r.year === s.year);
      const seeds = rows.filter((r) => r.seed !== null).sort((a, b) => a.seed! - b.seed!);
      const champion = rows.find((r) => r.result === 'Champion')!;
      const runnerUp = rows.find((r) => r.result === 'Runner-Up')!;
      const regularLeader = [...rows].sort((a, b) => (b.ap ?? -1) - (a.ap ?? -1) || b.pf - a.pf)[0];
      const heartbreaks = seeds.filter((r) => r.result !== 'Champion' && r.result !== 'Runner-Up' && r.final != null && r.final > (champion.final ?? 0));
      const margin = (champion.final ?? 0) - (runnerUp.final ?? 0);
      const parts = [
        `${champion.name}'s ${champion.team} (#${champion.seed} seed) won the ${s.year} title, beating ${runnerUp.name}'s ${runnerUp.team} (#${runnerUp.seed}) ${f1(champion.final ?? 0)}–${f1(runnerUp.final ?? 0)} over Weeks 16–17${margin < 5 ? ` — a ${f1(margin)}-point margin` : ''}.`,
        regularLeader.gov === champion.gov
          ? `They also led the regular season with ${regularLeader.ap ?? '—'} standings points (${regularLeader.wins}-${regularLeader.losses}).`
          : `${regularLeader.name} led the regular season with ${regularLeader.ap ?? '—'} standings points (${regularLeader.wins}-${regularLeader.losses}) but ${regularLeader.result === 'Runner-Up' ? 'fell in the final' : regularLeader.seed ? 'did not reach the final' : 'missed the playoffs'}.`,
      ];
      if (heartbreaks.length) {
        parts.push(`Heartbreak: ${heartbreaks.map((h) => `${h.name} (${f1(h.final!)})`).join(', ')} outscored the champion in Weeks 16–17 but had already been eliminated.`);
      }
      return { year: s.year, note: s.note, rows, seeds, champion, runnerUp, regularLeader, heartbreaks, summary: parts.join(' ') };
    })
    .sort((a, b) => b.year - a.year);
}

const VIEWS = buildViews();

const resultLabel: Record<string, string> = {
  Champion: 'Champion', 'Runner-Up': 'Runner-up', Semifinalist: 'Semifinalist', Purgatory: 'Purgatory (5th seed)', Missed: '—',
};

const Lore = () => (
  <Layout>
    <section className="py-12 md:py-16">
      <div className="container mx-auto px-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="mb-8">
          <h1 className="font-display text-3xl md:text-4xl font-bold mb-2">THE LORE</h1>
          <p className="text-muted-foreground">
            Every champion and playoff result in Men's League history, season by season. Weeks 14–15 scores are standings-adjusted; the top two advance to the Weeks 16–17 final.
          </p>
        </motion.div>

        <div className="bg-card border border-border rounded-lg p-4 mb-8 overflow-x-auto">
          <div className="flex items-center gap-2 mb-3">
            <Trophy className="text-gold" size={18} />
            <h2 className="font-display font-bold text-sm uppercase tracking-wider">Champions</h2>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider text-muted-foreground border-b border-border">
                <th className="py-2 pr-3">Year</th><th className="py-2 pr-3">Champion</th><th className="py-2 pr-3">Score</th><th className="py-2 pr-3">Runner-up</th><th className="py-2 pr-3">Score</th>
              </tr>
            </thead>
            <tbody>
              {VIEWS.map((v) => (
                <tr key={v.year} className="border-b border-border/50">
                  <td className="py-2 pr-3 font-bold text-accent">{v.year}</td>
                  <td className="py-2 pr-3"><span className="font-semibold">{v.champion.name}</span> <span className="text-muted-foreground">· #{v.champion.seed} {v.champion.team}</span></td>
                  <td className="py-2 pr-3 font-mono">{f1(v.champion.final ?? 0)}</td>
                  <td className="py-2 pr-3">{v.runnerUp.name} <span className="text-muted-foreground">· #{v.runnerUp.seed}</span></td>
                  <td className="py-2 pr-3 font-mono">{f1(v.runnerUp.final ?? 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Accordion type="single" collapsible className="space-y-4">
          {VIEWS.map((v) => (
            <AccordionItem key={v.year} value={`season-${v.year}`} className="bg-card rounded-lg border border-border overflow-hidden">
              <AccordionTrigger className="px-6 py-4 hover:no-underline hover:bg-accent/5">
                <div className="flex items-center gap-4 text-left">
                  <span className="font-display text-2xl font-bold text-accent">{v.year}</span>
                  <div>
                    <span className="font-semibold block">Champion: {v.champion.name}</span>
                    <span className="text-sm text-muted-foreground">{v.champion.team} · def. {v.runnerUp.name} {f1(v.champion.final ?? 0)}–{f1(v.runnerUp.final ?? 0)}</span>
                  </div>
                </div>
              </AccordionTrigger>
              <AccordionContent className="px-6 pb-6">
                <div className="space-y-6 pt-4">
                  <div>
                    <h2 className="font-display font-bold text-sm uppercase tracking-wider text-muted-foreground mb-2">Season Summary</h2>
                    <p className="leading-relaxed">{v.summary}</p>
                    {v.note && <p className="text-sm text-muted-foreground mt-1">{v.note}</p>}
                  </div>

                  <div className="bg-gradient-to-br from-gold/20 to-gold/5 rounded-lg p-5 border border-gold/30 space-y-4">
                    <div className="flex items-center gap-2">
                      <Trophy className="text-gold" size={20} />
                      <h2 className="font-display font-bold text-sm uppercase tracking-wider">Playoffs</h2>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2">Weeks 14–15 (standings-adjusted) · Top 2 advance</p>
                      <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                        {v.seeds.map((r) => {
                          const adv = r.result === 'Champion' || r.result === 'Runner-Up';
                          return (
                            <div key={r.gov} className={`rounded-lg border p-3 text-center ${adv ? 'bg-green-500/15 border-green-500/40' : 'bg-red-500/10 border-red-500/30'}`}>
                              <div className="flex items-center justify-center gap-1.5 mb-1">
                                {adv ? <Check className="text-green-600" size={16} /> : <X className="text-red-500" size={16} />}
                                <span className="text-xs text-accent font-bold">#{r.seed}</span>
                              </div>
                              <p className="text-xs font-semibold leading-tight">{r.name}</p>
                              <p className="text-[11px] text-muted-foreground leading-tight mb-1">{r.team}</p>
                              <p className={`font-mono text-sm font-bold ${adv ? 'text-green-700' : 'text-red-600'}`}>{f1(r.semi ?? 0)}</p>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-3">
                      <div>
                        <p className="text-xs text-gold uppercase tracking-wider mb-2 font-bold">Championship · Weeks 16–17</p>
                        <div className="bg-card/70 rounded border-2 border-gold/50 p-3 space-y-1 text-sm">
                          {[v.champion, v.runnerUp].map((r) => (
                            <div key={r.gov} className={`flex justify-between ${r === v.champion ? 'font-bold' : 'text-muted-foreground'}`}>
                              <span className="flex items-center gap-1.5"><span className="text-xs text-gold">#{r.seed}</span>{r.name}{r === v.champion && <Trophy className="text-gold" size={14} />}</span>
                              <span className="font-mono">{f1(r.final ?? 0)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2">Eliminated teams · Weeks 16–17</p>
                        <div className="bg-card/60 rounded border border-border p-3 space-y-1 text-sm">
                          {v.seeds.filter((r) => r.result !== 'Champion' && r.result !== 'Runner-Up').map((r) => {
                            const hb = v.heartbreaks.includes(r);
                            return (
                              <div key={r.gov} className="flex justify-between">
                                <span className="flex items-center gap-1.5"><span className="text-xs text-accent">#{r.seed}</span>{r.name}{hb && <HeartCrack className="text-red-500" size={14} aria-label="Outscored the champion" />}</span>
                                <span className={`font-mono ${hb ? 'text-red-600 font-bold' : ''}`}>{r.final != null ? f1(r.final) : 'Not recorded'}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <ListOrdered className="text-primary" size={18} />
                      <h2 className="font-display font-bold text-sm uppercase tracking-wider text-muted-foreground">Final Standings</h2>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="text-left text-xs uppercase tracking-wider text-muted-foreground border-b border-border">
                            <th className="py-1.5 pr-3">Finish</th><th className="py-1.5 pr-3">Governor</th><th className="py-1.5 pr-3">Team</th><th className="py-1.5 pr-3">Record</th><th className="py-1.5 pr-3">Points</th><th className="py-1.5 pr-3">PF</th><th className="py-1.5 pr-3">Playoffs</th>
                          </tr>
                        </thead>
                        <tbody>
                          {v.rows.map((r) => (
                            <tr key={r.gov} className="border-b border-border/40">
                              <td className="py-1.5 pr-3 font-semibold">{ordinal(r.rank)}</td>
                              <td className="py-1.5 pr-3"><Link className="hover:underline" to={`/meet-the-league/${r.gov}`}>{r.name}</Link></td>
                              <td className="py-1.5 pr-3 text-muted-foreground">{r.team}</td>
                              <td className="py-1.5 pr-3 font-mono">{r.wins}-{r.losses}{r.ties ? `-${r.ties}` : ''}</td>
                              <td className="py-1.5 pr-3 font-mono">{r.ap ?? '—'}</td>
                              <td className="py-1.5 pr-3 font-mono">{f1(r.pf)}</td>
                              <td className="py-1.5 pr-3">{r.seed ? `#${r.seed} · ` : ''}{resultLabel[r.result] ?? r.result}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  </Layout>
);

export default Lore;
