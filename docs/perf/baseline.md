# Techpulse performance baseline

Date: 20 Nov 2026

## Environment

- Windows workspace: `C:\Users\HomePC\Desktop\Techpulse`
- Frontend: React 19, Vite 7, Tailwind CSS 4, TypeScript 6
- Backend: FastAPI 0.115, Uvicorn, async SQLAlchemy 2, PostgreSQL 16, Redis 7, ARQ
- Node/npm: repository Node runtime; exact `node --version` was not captured before this baseline run
- Python: 3.13.5 system interpreter; the backend virtual environment was not selected for the test command
- Production build command: `npm run build`
- Dataset: no seeded production-like dataset was available locally
- Browser profile: not available; Lighthouse, DevTools waterfall, React Profiler, axe, and screenshots were not run

## Frontend baseline

One successful production build was already available from the current worktree before this performance sweep. Vite reported:

| Asset | Raw | Gzip |
| --- | ---: | ---: |
| Main JS | 409.74 KB | 129.68 KB |
| Charts JS | 373.56 KB | 109.02 KB |
| Forms JS | 119.23 KB | 36.43 KB |
| React vendor JS | 95.73 KB | 32.33 KB |
| Auth route JS | 84.64 KB | 24.15 KB |
| Workspace route JS | 81.29 KB | 20.85 KB |
| TanStack/query JS | 44.89 KB | 13.75 KB |
| Icons JS | 19.32 KB | 6.71 KB |
| Main CSS | 89.02 KB | 16.78 KB |

The current build output is therefore above the proposed application-shell JavaScript budget, with the charts chunk the largest obvious candidate for route-level loading. These values are build artifacts, not Lighthouse transfer measurements.

Five-run median could not be established: the first repeated-build attempt failed with `spawn EPERM` while Vite/esbuild was starting, and subsequent attempts failed the same way. The earlier successful build completed in approximately 25–59 seconds depending on cache state.

Dependency inventory shows both `lucide-react` and `react-icons`, plus Recharts, Framer Motion, cmdk, React Query, Axios, React Hook Form, Zod, and qs. No dependency is removed at baseline stage.

## Backend baseline

The backend stack and existing code indicate async SQLAlchemy with PostgreSQL, Redis, and ARQ. The repository has no locally available realistic seeded dataset or load-test run captured for this sweep.

Docker could not be queried because the Docker Desktop engine was unavailable:

```text
permission denied while trying to connect to the Docker API at npipe:////./pipe/dockerDesktopLinuxEngine
```

Backend pytest collection was attempted with the system Python and collected 462 tests, but 27 modules failed during collection because the system interpreter lacked the backend dependencies (`pydantic`, `pytest_asyncio`, and related packages). No latency, throughput, query-count, EXPLAIN, CPU, memory, upload, or download measurements are claimed.

The code inspection found positive baseline properties that must be preserved:

- Uploads are staged to temporary files and hashed incrementally by `LocalArtifactStager`.
- Downloads are authorized before signed URLs/files are produced and are streamed by the download route.
- Redis and ARQ are already present for shared infrastructure/background work.
- Existing auth refresh, authorization, validation, rate limiting, audit logging, and error handling remain out of scope.

## Proposed budgets

Until production measurements are available, the requested budgets remain provisional: public/auth initial JS <=170 KB gzip, authenticated shell initial JS <=250 KB gzip, CSS <=30 KB gzip, LCP <2.5s, INP <200ms, CLS <0.1, and typical read endpoint p95 <200ms on realistic data.

## Ranked candidates for the next measured phase

1. Defer the 109 KB gzip chart chunk to analytics/admin routes only, after confirming no public route imports it.
2. Investigate the 129.68 KB gzip main JS chunk and route chunk overlap with a treemap.
3. Verify whether `react-icons` and Framer Motion are used in production routes; remove only with repository and dynamic-use evidence.
4. Capture browser waterfalls and React Profiler traces with a running frontend/backend.
5. Run backend endpoint load tests and SQL query instrumentation against a seeded PostgreSQL dataset.

The first retained optimization is recorded in `docs/perf/report.md`: the admin analytics section is lazy-loaded so the Recharts chunk is deferred until that section is rendered.
