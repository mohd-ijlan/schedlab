# Roadmap

## Release preparation

- Complete the browser acceptance checklist in `validation.md`.
- Enable Pages and run the gated deployment workflow.
- Capture real application screenshots and publish the first tagged release.

## Potential next iterations

1. **Scheduling overhead:** model context-switch cost with explicit overhead segments; specify when costs apply before changing metrics.
2. **Multi-level feedback queue:** specify promotion, demotion and ageing rules, then add reference schedules.
3. **I/O bursts:** introduce blocked/runnable states with carefully defined simultaneous events.
4. **Larger experiments:** replace sorted arrays with a heap and deque; add timeline virtualisation and reproducible benchmarks.

Keep future work in issues with a failing reference test or measurable acceptance criterion. Avoid adding features solely to increase the technology count.
