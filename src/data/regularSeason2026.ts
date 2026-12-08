import { deriveStandings } from '@/lib/standingsFromScores';

// Final Weeks 1–13 scores captured December 8, 2026. Keep the complete field
// for historical weekly scoring; only hide the inactive team after derivation.
export const regularSeason2026Teams = [
  { suffix: '004', name: 'American Lurkers', owner: 'John Holcomb2', scores: [81.89,78.48,46.72,101.24,0,0,0] },
  { suffix: '007', name: 'Austin Area Brock Party', owner: 'James Holcomb', scores: [162.31,117.36,145.62,158.08,114.76,136.62,111.15,150.08,129.86,136.28,137.12,184.54,118.94] },
  { suffix: '009', name: 'Chicago Dawgs', owner: 'Will Hobart', scores: [149.95,133.66,118.28,146.78,128.7,110.5,141.62,100.46,111.72,127.9,131.9,137.4,133.56] },
  { suffix: '002', name: 'Franklin Fanatics', owner: 'Carlos Evans', scores: [133.14,136.08,143.68,127.06,120.6,151.46,136.21,120.52,112.86,104.68,79.88,123.5,102.68] },
  { suffix: '003', name: 'Nashville Kats', owner: 'Jackson Ferrell', scores: [127.21,123.28,142.68,150.72,94.52,110.36,127.98,93.56,111.92,121.62,91.38,166.52,121.8] },
  { suffix: '010', name: 'Nepo Beach Guppies', owner: 'Blake Blacklidge', scores: [111.04,98.96,108.99,120.46,124.68,115.96,154.34,105.62,116.58,163.02,140.4,109.04,65.98] },
  { suffix: '005', name: 'Queen City Harambes', owner: 'Bill Holcomb', scores: [118.76,113.69,115.38,89.98,140.52,117.8,94.16,116,96.5,82.04,85.8,110.16,136.56] },
  { suffix: '008', name: 'San Diego Gamblers', owner: 'John Aicklen', scores: [113.11,94.02,136.26,95.3,152.94,112.61,131.36,173.58,151.82,143.34,110.54,82.26,118.3] },
  { suffix: '001', name: 'Sylvan Park Forresters', owner: 'Ben Holcomb', scores: [161.4,126.8,125.14,96.8,201.14,119.96,135.59,119.5,116.86,195.26,120.92,146.26,138.5] },
  { suffix: '006', name: 'West NY Mary Washington Fire Ants', owner: 'Dino Nicandros', scores: [154.02,147.98,128.36,139.28,207.04,89.56,96.38,123.08,105.78,190.88,150.64,142.39,107.54] },
].map((team) => ({ ...team, id: `11111111-0001-0001-0001-000000000${team.suffix}` }));

export const regularSeason2026Scores = regularSeason2026Teams.flatMap((team) =>
  team.scores.map((score, index) => ({ teamId: team.id, week: index + 1, score }))
);

export const regularSeason2026Standings = deriveStandings(regularSeason2026Scores)
  .filter((standing) => regularSeason2026Teams.find((team) => team.id === standing.teamId)?.suffix !== '004')
  .map((standing) => {
    const team = regularSeason2026Teams.find((candidate) => candidate.id === standing.teamId);
    return {
      id: standing.teamId,
      name: team?.name ?? 'Unknown Team',
      owner: team?.owner ?? 'Unknown Owner',
      rank: standing.rank,
      totalPoints: standing.points,
      pointsFor: standing.pf,
      wins: standing.wins,
      losses: standing.losses,
      ties: standing.ties,
      avgPPW: standing.avgPPW,
    };
  });
