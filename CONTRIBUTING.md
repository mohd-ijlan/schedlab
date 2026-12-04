# Contributing

Use Node 22 or newer. There is no install step.

1. Create a focused branch from the current project source branch.
2. For scheduling changes, start with a hand-calculated test showing the expected process order and metrics.
3. Keep the engine pure. DOM, timers and storage belong in `app.js`.
4. Run `npm test`, `npm run check` and `npm run build`.
5. For interface changes, run the browser checklist in `docs/validation.md` and include actual screenshots.
6. Open a pull request describing the problem, behaviour change and checks actually performed.

Use two spaces, ES modules, LF endings and descriptive names. Do not commit generated `dist/`, credentials or unrelated files. New dependencies need a concrete benefit and a licence review. Treat everyone respectfully, keep discussion about the work, and never post someone else's private information.
