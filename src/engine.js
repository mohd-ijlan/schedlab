/** @typedef {{ id: string, arrival: number, burst: number, priority: number }} Process */
/** @typedef {'fcfs' | 'sjf' | 'srtf' | 'rr' | 'priority'} Algorithm */

export const algorithms = Object.freeze({
  fcfs: { name: 'FCFS', title: 'First come, first served', description: 'Arrival order decides. Simple and predictable, but a long job can hold up every short job behind it.' },
  sjf: { name: 'SJF', title: 'Shortest job first', description: 'The shortest available job runs to completion. Good average waiting time, but long jobs may wait.' },
  srtf: { name: 'SRTF', title: 'Shortest remaining time', description: 'A shorter arriving job can preempt the current one. Optimises waiting time when burst lengths are known.' },
  rr: { name: 'Round Robin', title: 'Round Robin', description: 'Ready processes take turns for one quantum. Smaller slices improve responsiveness at the cost of more switches.' },
  priority: { name: 'Priority', title: 'Non-preemptive priority', description: 'The lowest priority number runs next. Equal priorities use arrival order. No ageing is applied.' },
});

/** Validate untrusted JSON before it reaches the simulator or DOM. */
export function validateProcesses(input) {
  if (!Array.isArray(input) || input.length < 1 || input.length > 32) throw new Error('Use between 1 and 32 processes.');
  const ids = new Set();
  return input.map((p) => {
    if (!p || typeof p.id !== 'string' || !/^[A-Za-z][A-Za-z0-9_-]{0,11}$/.test(p.id)) throw new Error('Process IDs must start with a letter and contain up to 12 letters, digits, underscores or hyphens.');
    if (ids.has(p.id)) throw new Error(`Duplicate process ID: ${p.id}.`);
    ids.add(p.id);
    for (const [key, min, max] of [['arrival', 0, 1000], ['burst', 1, 1000], ['priority', 1, 99]]) {
      if (!Number.isInteger(p[key]) || p[key] < min || p[key] > max) throw new Error(`${p.id}: ${key} must be an integer from ${min} to ${max}.`);
    }
    return { id: p.id, arrival: p.arrival, burst: p.burst, priority: p.priority };
  });
}

/**
 * Event-driven single-core simulation. The clock jumps to arrivals, completions
 * or quantum boundaries; it never loops over individual time units.
 * Ties: arrival time, then original input order. RR enqueues arrivals at the
 * slice boundary before requeuing the interrupted process.
 * @param {Process[]} input
 * @param {Algorithm} algorithm
 * @param {number} quantum
 */
export function simulate(input, algorithm = 'fcfs', quantum = 2) {
  const processes = validateProcesses(input);
  if (!Object.hasOwn(algorithms, algorithm)) throw new Error('Unknown scheduling algorithm.');
  if (!Number.isInteger(quantum) || quantum < 1 || quantum > 1000) throw new Error('Quantum must be an integer from 1 to 1000.');
  const pending = processes.map((p, index) => ({ ...p, index, remaining: p.burst, first: null, completion: null }))
    .sort((a, b) => a.arrival - b.arrival || a.index - b.index);
  const jobs = [...pending];
  const ready = [];
  const timeline = [];
  let time = 0;
  let cursor = 0;
  let completed = 0;
  let dispatches = 0;
  const enqueue = () => {
    while (cursor < pending.length && pending[cursor].arrival <= time) ready.push(pending[cursor++]);
  };
  const segment = (id, start, end) => {
    const last = timeline.at(-1);
    if (algorithm !== 'rr' && last?.id === id && last.end === start) last.end = end;
    else timeline.push({ id, start, end });
  };
  while (completed < processes.length) {
    enqueue();
    if (!ready.length) {
      const next = pending[cursor].arrival;
      segment(null, time, next);
      time = next;
      continue;
    }
    if (algorithm !== 'rr') {
      ready.sort((a, b) => {
        const score = algorithm === 'sjf' ? a.burst - b.burst
          : algorithm === 'srtf' ? a.remaining - b.remaining
            : algorithm === 'priority' ? a.priority - b.priority : 0;
        return score || a.arrival - b.arrival || a.index - b.index;
      });
    }
    const job = ready.shift();
    job.first ??= time;
    let duration = job.remaining;
    if (algorithm === 'rr') duration = Math.min(duration, quantum);
    if (algorithm === 'srtf' && cursor < pending.length) duration = Math.min(duration, pending[cursor].arrival - time);
    segment(job.id, time, time + duration);
    dispatches++;
    time += duration;
    job.remaining -= duration;
    enqueue();
    if (job.remaining > 0) ready.push(job);
    else { job.completion = time; completed++; }
  }
  const rows = jobs.sort((a, b) => a.index - b.index).map((p) => ({
    id: p.id, arrival: p.arrival, burst: p.burst, priority: p.priority,
    first: p.first, completion: p.completion,
    turnaround: p.completion - p.arrival,
    waiting: p.completion - p.arrival - p.burst,
    response: p.first - p.arrival,
  }));
  const average = (key) => rows.reduce((sum, p) => sum + p[key], 0) / rows.length;
  const busy = rows.reduce((sum, p) => sum + p.burst, 0);
  const switches = timeline.reduce((count, s, i) => count + Number(i > 0 && s.id !== null && timeline[i - 1].id !== null && s.id !== timeline[i - 1].id), 0);
  return {
    algorithm, quantum, timeline, rows,
    metrics: { waiting: average('waiting'), turnaround: average('turnaround'), response: average('response'),
      utilisation: busy / time * 100, throughput: rows.length / time, makespan: time,
      busy, idle: time - busy, switches, dispatches, maxWait: Math.max(...rows.map((p) => p.waiting)) },
  };
}

export function compare(processes, quantum = 2) {
  return Object.keys(algorithms).map((key) => simulate(processes, key, quantum));
}

export function toCSV(result) {
  const columns = ['id', 'arrival', 'burst', 'priority', 'first', 'completion', 'turnaround', 'waiting', 'response'];
  return [columns.join(','), ...result.rows.map((row) => columns.map((key) => row[key]).join(','))].join('\r\n') + '\r\n';
}
