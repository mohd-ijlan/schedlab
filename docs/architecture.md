# Architecture

## Data flow

Workload inputs and imported JSON pass through `validateProcesses`. The engine receives a fresh copy, returns a schedule and process metrics, and does not access global state. The UI computes all five policies, renders the active one and persists valid inputs. Playback changes only a cursor over the computed schedule.

## Event loop

1. Sort pending jobs by arrival and original input position.
2. Admit all arrivals at the current time into the ready queue.
3. If the queue is empty, append an idle interval and jump to the next arrival.
4. Select by arrival, burst, remaining burst or priority; RR uses FIFO.
5. Run to completion, next arrival (SRTF), or quantum boundary (RR).
6. Admit arrivals before returning unfinished work to the queue.
7. Repeat until all jobs complete; derive metrics from first-run and completion times.

SRTF reconsiders the ready queue at arrival boundaries. Adjacent identical segments merge because a re-evaluation is not necessarily a preemption. RR preserves slice boundaries for teaching, including consecutive slices for a single process.

## Complexity

Let n be process count and e be the number of scheduling events. The current straightforward ready-queue sort is O(e × n log n); storage is O(n + e). RR uses FIFO array operations, giving O(e × n) with this bounded implementation. n is capped at 32. A heap/deque would suit much larger workloads but would add complexity with little benefit at this scale.

The simulator does not claim real-time scheduling fidelity. The known-burst assumption is especially important for SJF and SRTF, since production schedulers generally estimate future CPU use.

## Boundaries

- `engine.js`: scheduling, input validation, metrics and result CSV.
- `workloads.js`: bundled examples and versioned JSON envelope parsing.
- `app.js`: browser state and rendering. Validated IDs and numeric values are the only user-controlled values inserted into HTML; imported errors use textContent.
- `serve.mjs`: development-only localhost server that exposes only the entry point and static app assets.

The static app has no remote persistence and never loads a third-party script. Local storage failure leaves the app usable for the current session. Invalid imports retain the current workload. Invalid numeric edits clear stale results and disable export until corrected.

## Reproducibility

The same input order, policy and quantum produce the same output. Time units are abstract and integers. The test oracle deliberately advances one time unit at a time to avoid reproducing the production event-loop logic. Seeded test generation has a fixed initial seed and no external randomness.
