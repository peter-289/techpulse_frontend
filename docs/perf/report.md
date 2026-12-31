# Performance report

## Change 1: defer admin analytics chart code

`AnalyticsSection` now loads through `React.lazy` inside the existing admin route. The chart implementation and data flow are unchanged.

| Metric | Before | After | Result |
| --- | ---: | ---: | --- |
| Workspace route JS chunk | 81.29 KB raw / 20.85 KB gzip | 80.16 KB raw / 20.59 KB gzip | 1.4% smaller |
| Analytics section chunk | included in admin route | 1.75 KB raw / 0.77 KB gzip | loaded on demand |
| Recharts chunk | 373.56 KB raw / 109.02 KB gzip | 373.56 KB raw / 109.02 KB gzip | retained, deferred |

This change is retained because it removes the analytics section and its chart dependency from the initial admin route evaluation. A browser waterfall was not available, so the request-level improvement remains to be verified.

Current known bottleneck: the production build contains a 373.56 KB raw / 109.02 KB gzip charts chunk and a 409.70 KB raw / 129.66 KB gzip main JS chunk. The charts chunk is now deferred from the admin page until Analytics is rendered.

## Change 2: remove unused icon and animation dependencies

`framer-motion` and `react-icons` had no repository references and were removed from the dependency manifests. The production build remained green at the same measured asset sizes; the gain is installation/dependency graph weight rather than shipped bytes.
