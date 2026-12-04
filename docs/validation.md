# Validation record

## Automated checks

Run `npm test`, `npm run check`, `npm run build` and `npm run test:coverage` from the repository root.

Local result on Node 24.15.0: all 20 tests, syntax checks and static build passed. The engine and workload modules have 100% reported line, branch and function coverage; browser UI code is not included in that figure. The HTTP smoke script is included in CI, but the local attempt was blocked by the execution sandbox denying loopback socket connections (EACCES), so it is not recorded as a local pass.

The 20 engine tests cover:

- Hand-calculated reference schedules and metrics.
- SRTF preemption and equal-remaining-time ties.
- Round Robin arrivals during and exactly at a quantum boundary.
- Stable input-order tie-breaking, non-preemptive priority and idle intervals.
- Non-mutation of frozen input, unsupported algorithms and invalid numeric values.
- Unsafe or duplicate identifiers, JSON versioning and CSV output.
- 150 seeded workloads compared to an independent SRTF oracle.
- For every generated workload and every policy: service-time conservation, contiguous positive-length segments, arrivals respected and non-negative waiting/response.
- The 32-process, 32,000-unit workload at quantum 1.

These checks validate simulation behaviour; they do not prove a production scheduler's performance or provide formal verification.

## Browser acceptance checklist (pending)

- [ ] Run each preset with each policy and inspect the text timeline and visual blocks.
- [ ] Play, pause, step, scrub, reset and switch policies during playback.
- [ ] Add/remove processes; confirm keyboard focus and minimum/maximum counts.
- [ ] Enter blank, negative and fractional values; confirm visible errors and disabled stale exports.
- [ ] Import malformed, oversized and duplicate-ID JSON; ensure current input is retained.
- [ ] Export and reimport JSON; inspect CSV in a spreadsheet.
- [ ] Reload a saved workspace and repeat with local storage unavailable.
- [ ] Check at 390, 768 and 1440 pixels; ensure tables scroll without page-level overflow.
- [ ] Check keyboard navigation, focus visibility, screen-reader announcements and contrast.
- [ ] Confirm there are no console errors or external app network requests.

Browser control was unavailable in the build environment, so these checks are intentionally not marked complete. CI executes the automated checks on four OS/Node combinations; inspect the actual Actions run before asserting CI success.
