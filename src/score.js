// End-of-level scoring: replay the SAME ships with each benchmark algorithm
// and compare. Same arrivals for everyone = a fair comparison (this is the
// "common random numbers" idea from simulation: compare policies on identical
// inputs, so the difference comes from the decisions, not from luck).
import { runPolicy } from './engine.js';
import { fcfs, mostUrgent, sharedLine } from './policies.js';

export const BENCHMARKS = [
  { id: 'fcfs', name: 'First come, first served', policy: fcfs,
    blurb: 'Each ship takes the berth where it would finish soonest, in order of arrival.' },
  { id: 'shared', name: 'Shared line', policy: sharedLine,
    blurb: 'All ships wait in one line and take the first berth that frees up.' },
  { id: 'urgent', name: 'Most urgent first', policy: mostUrgent,
    blurb: 'When a berth frees up, it takes the waiting ship whose free time runs out first.' },
];

// Star 2 = beat the BEST of the simple rules (everything except FCFS), so a
// single trick (like pressing "First free berth" on every ship) can't earn it.

// Star 3 needs the "best possible" cost for this level. That benchmark isn't
// built yet (50 ships is too many for brute force), so `best` may be null.
export function scoreLevel(config, ships, playerCost, best = null) {
  const results = BENCHMARKS.map((b) => ({
    ...b, ...runPolicy(config, ships, b.policy).results(),
  }));
  const [first, ...simple] = results;
  const rule = simple.reduce((a, b) => (b.netCost < a.netCost ? b : a));
  const stars = [
    { label: `Beat ${first.name}`, target: first.netCost, earned: playerCost < first.netCost },
    { label: 'Beat the best simple rule', target: rule.netCost, earned: playerCost < rule.netCost },
    best === null
      ? { label: 'Within 5% of the best possible', target: null, earned: false, locked: true }
      : { label: 'Within 5% of the best possible', target: best + 0.05 * Math.abs(best),
          earned: playerCost <= best + 0.05 * Math.abs(best) },
  ];
  return { results, stars, count: stars.filter((s) => s.earned).length };
}
