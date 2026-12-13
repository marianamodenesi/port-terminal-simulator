import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVEL_1 } from '../src/config.js';
import { generateShips } from '../src/random.js';
import { Simulation, runPolicy } from '../src/engine.js';
import { fcfs, mostUrgent, sharedLine } from '../src/policies.js';
import { scoreLevel } from '../src/score.js';

const ships = generateShips(LEVEL_1, LEVEL_1.seed);

test('most urgent first serves the waiting ship with the earliest due time', () => {
  const sim = new Simulation(LEVEL_1, ships);
  while (sim.step()) {
    const before = sim.ships.filter((s) => s.status === 'waiting' && !s.assignedTo);
    const idleB1 = !sim.berth('B1').current && !sim.berth('B1').queue.length;
    mostUrgent(sim);
    if (idleB1 && before.length > 1) {
      const chosen = sim.berth('B1').current;
      const due = (s) => s.arrival + s.laytime;
      assert.equal(due(chosen), Math.min(...before.map(due)));
      return;
    }
  }
  assert.fail('no contested B1 decision found');
});

test('on the level 1 seed, most urgent first beats FCFS by a clear margin', () => {
  const f = runPolicy(LEVEL_1, ships, fcfs).results().netCost;
  const u = runPolicy(LEVEL_1, ships, mostUrgent).results().netCost;
  assert.ok(u < f * 0.95, `urgent ${u} vs fcfs ${f}`);
});

test('stars: one per benchmark beaten, third locked until best possible exists', () => {
  const { results, stars } = scoreLevel(LEVEL_1, ships, 0);
  const f = results[0].netCost;
  const u = Math.min(...results.slice(1).map((r) => r.netCost));
  assert.equal(scoreLevel(LEVEL_1, ships, f + 1).count, 0);
  assert.equal(scoreLevel(LEVEL_1, ships, (f + u) / 2).count, 1);
  assert.equal(scoreLevel(LEVEL_1, ships, u - 1).count, 2);
  assert.ok(stars[2].locked);
  assert.equal(scoreLevel(LEVEL_1, ships, 100, 100).count, 3);
});

test('pressing "First free berth" on every ship does not earn star 2', () => {
  const shared = runPolicy(LEVEL_1, ships, sharedLine).results().netCost;
  assert.ok(scoreLevel(LEVEL_1, ships, shared).count <= 1);
});
