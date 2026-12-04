# Security policy

SchedLab is a static teaching application. It is not a multi-user service or an operating-system scheduler.

## Data handling

Workloads stay in the current browser's local storage unless the user exports them. No analytics or backend is included. Imported JSON is bounded and validated. Process IDs cannot contain HTML, quotes or spreadsheet formula prefixes.

The included HTTP server is for local development and binds to `127.0.0.1`. Do not use it as a production application server; deploy `dist/` to a static host instead.

## Reporting

Use GitHub private vulnerability reporting if enabled on the source repository. If that facility is unavailable, open a minimal issue asking for a private reporting channel without including exploit details, credentials or private workloads. Do not post sensitive material in a public issue. No response-time guarantee is offered.
