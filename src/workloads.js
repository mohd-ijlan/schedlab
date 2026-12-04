export const presets = {
  mixed: { name: 'Mixed workload', note: 'A long task arrives first, followed by shorter jobs. Compare response time across policies.', processes: [
    { id: 'P1', arrival: 0, burst: 8, priority: 3 },
    { id: 'P2', arrival: 1, burst: 4, priority: 1 },
    { id: 'P3', arrival: 2, burst: 2, priority: 2 },
    { id: 'P4', arrival: 3, burst: 5, priority: 4 },
    { id: 'P5', arrival: 6, burst: 3, priority: 2 },
  ] },
  convoy: { name: 'Convoy effect', note: 'One long job blocks four short jobs in FCFS. Try SJF to see how ordering changes waiting time.', processes: [
    { id: 'P1', arrival: 0, burst: 20, priority: 3 },
    ...[2, 3, 4, 5].map((i) => ({ id: `P${i}`, arrival: 0, burst: 2, priority: 2 })),
  ] },
  idle: { name: 'Bursty arrivals', note: 'Gaps between arrivals leave the CPU idle. Utilisation includes time from t = 0.', processes: [
    { id: 'P1', arrival: 2, burst: 3, priority: 2 },
    { id: 'P2', arrival: 3, burst: 2, priority: 1 },
    { id: 'P3', arrival: 12, burst: 4, priority: 3 },
    { id: 'P4', arrival: 20, burst: 2, priority: 2 },
  ] },
};

export function parseWorkload(text) {
  const data = JSON.parse(text);
  if (!data || data.version !== 1 || !Array.isArray(data.processes)) throw new Error('Expected a version 1 SchedLab workload.');
  return data.processes;
}
