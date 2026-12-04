import { test } from 'node:test';
import assert from 'node:assert/strict';
import { algorithms, simulate, compare, validateProcesses, toCSV } from '../src/engine.js';
import { parseWorkload, presets } from '../src/workloads.js';

const p = (id, arrival, burst, priority = 1) => ({ id, arrival, burst, priority });
const sequence = (result) => result.timeline.map(({ id, start, end }) => [id, start, end]);
test('FCFS reference schedule and all per-process metrics', () => {
  const r = simulate([p('A', 0, 5), p('B', 1, 3), p('C', 2, 1)], 'fcfs');
  assert.deepEqual(sequence(r), [['A', 0, 5], ['B', 5, 8], ['C', 8, 9]]);
  assert.deepEqual(r.rows.map((x) => [x.completion, x.waiting, x.turnaround, x.response]), [[5, 0, 5, 0], [8, 4, 7, 4], [9, 6, 7, 6]]);
  assert.equal(r.metrics.waiting, 10 / 3);
  assert.equal(r.metrics.switches, 2);
});
test('SJF picks the shortest ready job, never a future arrival', () => {
  assert.deepEqual(sequence(simulate([p('A', 0, 5), p('B', 1, 3), p('C', 2, 1)], 'sjf')), [['A', 0, 5], ['C', 5, 6], ['B', 6, 9]]);
});
test('SRTF preempts for a shorter arrival', () => {
  const r = simulate([p('A', 0, 8), p('B', 1, 4), p('C', 2, 2)], 'srtf');
  assert.deepEqual(sequence(r), [['A', 0, 1], ['B', 1, 2], ['C', 2, 4], ['B', 4, 7], ['A', 7, 14]]);
  assert.deepEqual(r.rows.map((x) => x.waiting), [6, 2, 0]);
});
test('SRTF equal remaining time retains earlier arrival', () => {
  assert.deepEqual(sequence(simulate([p('A', 0, 4), p('B', 2, 2)], 'srtf')), [['A', 0, 4], ['B', 4, 6]]);
});
test('RR enqueues quantum-boundary arrivals before the interrupted process', () => {
  const r = simulate([p('A', 0, 4), p('B', 2, 2)], 'rr', 2);
  assert.deepEqual(sequence(r), [['A', 0, 2], ['B', 2, 4], ['A', 4, 6]]);
  assert.deepEqual(r.rows.map((x) => x.response), [0, 0]);
});
test('RR preserves arrivals within a quantum in arrival order', () => {
  assert.deepEqual(sequence(simulate([p('A', 0, 5), p('C', 2, 1), p('B', 1, 1)], 'rr', 3)), [['A', 0, 3], ['B', 3, 4], ['C', 4, 5], ['A', 5, 7]]);
});
test('RR records slice boundaries without counting self switches', () => {
  const r = simulate([p('A', 0, 5)], 'rr', 2);
  assert.equal(r.timeline.length, 3);
  assert.equal(r.metrics.switches, 0);
});
test('large RR quantum reduces to FCFS', () => {
  const jobs = [p('A', 0, 4), p('B', 2, 2)];
  assert.deepEqual(simulate(jobs, 'rr', 100).rows, simulate(jobs, 'fcfs').rows);
});
test('priority uses smaller numbers and does not preempt', () => {
  assert.deepEqual(sequence(simulate([p('A', 0, 5, 5), p('B', 1, 3, 4), p('C', 2, 2, 1)], 'priority')), [['A', 0, 5], ['C', 5, 7], ['B', 7, 10]]);
});
test('stable ties use input order, not alphabetical IDs', () => {
  for (const key of Object.keys(algorithms)) assert.equal(simulate([p('Z', 0, 2), p('A', 0, 2)], key).timeline[0].id, 'Z');
});
test('initial idle and gaps count towards utilisation and makespan', () => {
  const r = simulate([p('A', 3, 2), p('B', 8, 2)]);
  assert.deepEqual(sequence(r), [[null, 0, 3], ['A', 3, 5], [null, 5, 8], ['B', 8, 10]]);
  assert.equal(r.metrics.utilisation, 40);
  assert.equal(r.metrics.throughput, .2);
  assert.equal(r.metrics.switches, 0);
});
test('simulator never mutates callers or frozen input', () => {
  const jobs = Object.freeze([Object.freeze(p('A', 2, 5))]);
  simulate(jobs, 'srtf');
  assert.deepEqual(jobs, [p('A', 2, 5)]);
});
test('rejects malformed IDs, duplicate IDs and HTML or formula payloads', () => {
  for (const id of ['', '=SUM(A1)', '<script>', 'a b', '0a', 'a'.repeat(13)]) assert.throws(() => simulate([p(id, 0, 1)]));
  assert.throws(() => simulate([p('A', 0, 1), p('A', 1, 1)]), /Duplicate/);
});
test('rejects invalid numeric values and process counts', () => {
  for (const value of [NaN, Infinity, 1.5, -1, '2', null, 1001]) assert.throws(() => simulate([p('A', 0, value)]));
  for (const jobs of [[], null, {}, new Array(33).fill(p('A', 0, 1))]) assert.throws(() => validateProcesses(jobs));
  assert.throws(() => simulate([p('A', -1, 1)]));
  assert.throws(() => simulate([p('A', 0, 1, 0)]));
});
test('rejects unsupported policies and invalid quantum', () => {
  assert.throws(() => simulate([p('A', 0, 1)], 'constructor'));
  for (const q of [0, -1, 1.2, Infinity, 1001, NaN]) assert.throws(() => simulate([p('A', 0, 1)], 'rr', q));
});
test('CSV contains reproducible per-process results', () => {
  assert.equal(toCSV(simulate([p('A', 2, 3)])), 'id,arrival,burst,priority,first,completion,turnaround,waiting,response\r\nA,2,3,1,2,5,3,0,0\r\n');
});
test('JSON workload round trip and version rejection', () => {
  const jobs = presets.mixed.processes;
  assert.deepEqual(validateProcesses(parseWorkload(JSON.stringify({ version: 1, processes: jobs }))), jobs);
  for (const value of ['{', '{}', 'null', '{"version":2,"processes":[]}']) assert.throws(() => parseWorkload(value));
});
test('comparison runs all policies on the same workload', () => {
  assert.deepEqual(compare(presets.mixed.processes).map((r) => r.algorithm), Object.keys(algorithms));
});

// Independent time-step oracle for the preemptive shortest-remaining policy.
function srtfOracle(jobs) {
  const remaining = jobs.map((p) => p.burst);
  const completed = jobs.map(() => 0);
  let time = 0;
  while (remaining.some((r) => r > 0)) {
    const candidates = jobs.map((p, i) => ({ ...p, i })).filter((p) => p.arrival <= time && remaining[p.i] > 0)
      .sort((a, b) => remaining[a.i] - remaining[b.i] || a.arrival - b.arrival || a.i - b.i);
    const next = candidates[0];
    time++;
    if (next && --remaining[next.i] === 0) completed[next.i] = time;
  }
  return completed;
}
test('seeded random workloads agree with an independent tick-based SRTF oracle', () => {
  let seed = 72;
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed; };
  for (let run = 0; run < 150; run++) {
    const jobs = Array.from({ length: 1 + random() % 12 }, (_, i) => p(`P${i}`, random() % 20, 1 + random() % 15, 1 + random() % 5));
    assert.deepEqual(simulate(jobs, 'srtf').rows.map((r) => r.completion), srtfOracle(jobs));
    for (const policy of Object.keys(algorithms)) {
      const r = simulate(jobs, policy, 1 + random() % 5);
      assert.equal(r.timeline[0].start, 0);
      assert.equal(r.timeline.at(-1).end, r.metrics.makespan);
      for (let i = 0; i < r.timeline.length; i++) {
        const s = r.timeline[i];
        assert.ok(s.end > s.start);
        if (i) assert.equal(s.start, r.timeline[i - 1].end);
        if (s.id) assert.ok(s.start >= jobs.find((p) => p.id === s.id).arrival);
      }
      for (const row of r.rows) {
        assert.ok(row.waiting >= 0 && row.response >= 0 && row.response <= row.waiting);
        assert.equal(r.timeline.filter((s) => s.id === row.id).reduce((total, s) => total + s.end - s.start, 0), row.burst);
      }
    }
  }
});
test('maximum accepted workload completes with bounded timeline size', () => {
  const r = simulate(Array.from({ length: 32 }, (_, i) => p(`P${i}`, 1000, 1000)), 'rr', 1);
  assert.equal(r.metrics.makespan, 33000);
  assert.equal(r.timeline.length, 32001);
});
