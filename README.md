# SchedLab

**Every process. Every decision.** A local-first CPU scheduling workbench that makes operating-systems trade-offs visible.

![SchedLab illustrated scheduling overview](docs/banner.svg)

[![CI](https://github.com/mohd-ijlan/schedlab/actions/workflows/ci.yml/badge.svg)](https://github.com/mohd-ijlan/schedlab/actions/workflows/ci.yml)
![Node 22+](https://img.shields.io/badge/node-%E2%89%A522-35583b)
![MIT licence](https://img.shields.io/badge/licence-MIT-c4f179)
![Runtime dependencies: 0](https://img.shields.io/badge/runtime_dependencies-0-35583b)

SchedLab turns a process table into an execution timeline, process-level metrics and an apples-to-apples comparison of five CPU scheduling policies. It is built around a deterministic event-driven engine rather than animation timers, so playback cannot change the result.

**Source:** [mohd-ijlan/schedlab](https://github.com/mohd-ijlan/schedlab).

## Try it locally

Requires **Node.js 22 or newer** and Git. No package installation, API keys or backend are needed.

```sh
git clone https://github.com/mohd-ijlan/schedlab.git
cd schedlab
npm run dev
```

Open **http://127.0.0.1:5173**. The development server only listens on your own computer.

1. Start with **Convoy effect** and select **FCFS**.
2. Switch to **SJF** to see short jobs move ahead of the long job.
3. Try **Round Robin**, then change the quantum to compare responsiveness.
4. Step through scheduling events, inspect the process table, and export the results.

## Features

- FCFS, shortest job first, shortest remaining time first, Round Robin and non-preemptive priority.
- Editable workloads, three teaching scenarios, JSON import/export and validated local persistence.
- Execution timeline with idle intervals, event-based playback, stepping and scrubbing.
- Average waiting, turnaround and response time; utilisation, throughput and worst-case waiting time.
- All-policy waiting-time comparison, computed from the exact same input.
- Per-process results and spreadsheet-friendly CSV exports.
- Responsive layout, keyboard-operable controls, labelled inputs, a text alternative to the timeline and reduced-motion support.
- No runtime dependencies, analytics, external fonts, accounts or app network calls.

## Engineering decisions

| Decision | Why it matters |
| --- | --- |
| Pure scheduling engine | Reproducible results, independently testable without a browser. |
| Event-driven clock | Jumps to arrivals, completions and quantum boundaries instead of iterating over every time unit. |
| Deterministic tie-breaking | Equal scores resolve by arrival time, then input order. |
| Independent correctness oracle | Seeded workloads compare SRTF against a separate time-step implementation. |
| Bounded, validated input | Rejects duplicate IDs, invalid numbers, excessive process counts and unsafe imported identifiers. |
| Dependency-free ES modules | Small, inspectable codebase; no dependency installation is needed to build or test. |
| Explicit model limitations | Results do not pretend to benchmark a real operating system. |

## Verify and build

```sh
npm test
npm run test:coverage
npm run check
npm run build
npm run smoke
```

The test suite has **20 tests**, including 150 seeded workloads checked for conservation, continuity, non-negative metrics and SRTF oracle agreement. It also tests the maximum supported workload. `check` performs JavaScript syntax validation; it is not a type checker or a full linter.

The build copies the static application into `dist/`. Serve that directory with any static web host. Relative URLs support hosting below a repository path.

GitHub Actions runs tests, syntax checks, a build and HTTP smoke checks on Node 22 and 24, on both Ubuntu and Windows. The separate Pages workflow is **manual**; it requires Pages to be enabled with GitHub Actions as its source.

## Model and formulas

One CPU, one known CPU burst per process, integer time units, no I/O and zero scheduling overhead. Lower priority numbers run first. Priority ageing is not modelled.

| Metric | Definition |
| --- | --- |
| Turnaround | completion − arrival |
| Waiting | turnaround − burst |
| Response | first run − arrival |
| CPU utilisation | total burst time / last completion time × 100 |
| Throughput | process count / last completion time |
| Context switches | Direct transitions between different processes; idle transitions excluded. |

The observation window begins at **t = 0**, so initial idle time affects utilisation and throughput. Round Robin queues arrivals at a slice boundary before requeuing the interrupted process. Contiguous RR slices remain visible even if the same process runs again; that does not count as a context switch.

## Limits and validation status

- 1–32 processes; arrivals 0–1000, bursts 1–1000, priorities 1–99 and quantum 1–1000.
- JSON imports are capped at 64 KB. IDs use a restricted identifier format; arbitrary text is never inserted into the UI.
- The visual timeline displays at most the first 200 segments and labels truncation. Playback, metrics and exports use the complete schedule.
- Local storage is per browser and origin. JSON export is the portable backup.
- Engine tests, syntax checks, build and local HTTP smoke checks are automated. Interactive browser and assistive-technology verification are still pending; no accessibility certification is claimed.
- There is no hosted demo or published release yet.

## Project map

```text
src/engine.js           Scheduling and metrics; no DOM or storage
src/workloads.js        Scenarios and versioned import format
src/app.js              Interaction, playback, persistence and rendering
src/style.css           Responsive interface
test/engine.test.js     Reference examples, edge cases and seeded oracle
scripts/               Local server, syntax checker and static build
docs/                  Architecture, validation and roadmap
.github/               CI, optional deployment and contribution templates
```

Read the [architecture](docs/architecture.md), [validation notes](docs/validation.md), [roadmap](docs/roadmap.md), [contributing guide](CONTRIBUTING.md) and [security policy](SECURITY.md).

## Licence

[MIT](LICENSE) · Mohammed Ijlan KB. Includes AI-assisted implementation.
