# System design migration changelog

## Foundation milestone

- Added the shared semantic `StatusBadge` map and routed the admin compatibility badge through it.
- Standardized shared `Button`, `Input`, `Select`, `Textarea`, `Badge`, loading, empty, and error states on the admin token set.
- Removed shadows, glass effects, gradients, and large-radius treatment from the shared toast surface.
- Refined the workspace shell navigation rail, expanded menu, drawer overlay, and menu controls to use the shared surface and border system.
- Reworked the workspace dashboard metrics, cards, attention state, activity feed, and discovery sections without changing their query or navigation behavior.
- Reworked the admin overview to show metrics, needs-attention status, system health, and recent activity from existing API data.
- Added `scope="col"` to the shared data table headers.
- Reworked the workspace account menu with a consistent account identity header, semantic menu roles, active trigger state, and token-based menu actions.
- Reworked the software upload form panels, labels, fields, drop zone, file rows, progress state, and responsive layout using the shared semantic tokens.
- Standardized the shared select control sizing and focus treatment for category and other select fields.

## Cleanup

- Removed the workspace dashboard's decorative Sparkles action icon and SVG-style KPI sparkline implementation.
- No dependencies, routes, API contracts, or business logic were removed.

## Verification

- `npm run typecheck`: passed.
- `npm run build`: passed.
- Browser screenshots, axe, and Lighthouse were not run in this environment.
