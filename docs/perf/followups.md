# Performance follow-ups

- Start Docker Desktop and provide a realistic PostgreSQL/Redis dataset before backend latency, query, memory, upload, and download claims are made.
- Run the backend test suite through `techpulse_backend\venv` or install the pinned requirements in an isolated environment.
- Run Lighthouse, axe, Playwright screenshots, network waterfalls, and React Profiler recordings against the production build.
- Add a bundle visualizer only if it can be run without changing production behavior; retain its treemap as a baseline artifact.
- Decide whether the second icon package (`react-icons`) is externally required before considering removal.
- Decide whether dark-theme support remains required before changing theme-related asset or CSS budgets.
