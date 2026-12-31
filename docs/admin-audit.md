# TechPulse Admin Dashboard Audit

Date: 19 Nov 2026
Scope: Admin Dashboard only
Baseline commit state: existing working tree, before the next design-system pass

## Baseline verification

| Check | Result | Notes |
| --- | --- | --- |
| TypeScript | Pass | `npm run typecheck` completed successfully. |
| Production build | Pass | The previous admin design pass completed `npm run build` successfully. |
| ESLint | Pass with warnings | 3 warnings, 0 errors. One is in `admin/ui/sections/users-section.jsx` for an unused `setFeedback` prop; two are pre-existing in the software-details page. |
| Vitest | Not runnable in sandbox | Vitest configuration startup fails with Node/esbuild `spawn EPERM`. |
| Playwright | Not runnable | The project has no installed Chromium binary. The browser download timed out from the Playwright CDN. |
| Screenshots | Not captured | No browser was available; no visual verification is claimed. |

Tailwind version detected: Tailwind CSS v4.x from `package.json`. The current admin implementation still relies primarily on `admin-page.css`, so it does not yet satisfy the Tailwind-only requirement.

## Current structure

The admin experience is composed from:

- `src/pages/admin/ui/admin-shell.tsx`: shell and navigation.
- `src/pages/admin/ui/admin-page.jsx`: page-level state, data orchestration, section switching, exports, confirmations, and composition.
- `src/pages/admin/ui/admin-page.css`: admin-specific design tokens and component styling.
- `src/pages/admin/ui/sections/*`: overview, users, software, categories, analytics, logs, health, and security sections.
- `src/entities/admin/api/*`: dashboard queries and mutations.
- `src/entities/category/api/*`: category data and bulk creation.

## Findings by page and severity

### Global shell — High

- The shell and page content previously used two navigation systems: a sidebar and an in-page tab navigation. This created duplicated orientation and inconsistent active states.
- The sidebar is not grouped into marketplace, people, finance, and operations areas.
- There is no mobile off-canvas drawer or focus-managed menu button. The current responsive behavior reflows the sidebar instead.
- The header does not provide a consistent breadcrumb/page-header pattern or an admin account menu/sign-out control.
- The admin shell uses a separate CSS system rather than the project’s Tailwind design primitives.

### Global styling — High

- Admin styling is concentrated in a large bespoke CSS file rather than reusable Tailwind UI primitives.
- Raw color values and ad-hoc component selectors are repeated in the admin stylesheet.
- The current design uses more rounded panels and shadows than the requested restrained SaaS direction.
- Status rendering is implemented through a small `Pill` helper, but there is no domain-aware `StatusBadge` map separating review status, scan result, account status, and transaction status.
- Spacing, typography, radius, and control sizing are not exposed through a shared Tailwind v4 theme.

### Overview — Medium

- The overview renders six KPI blocks, while the requested layout targets four or five operational metrics.
- Trend data is represented by decorative SVG sparklines without a clear comparison period or accessible textual interpretation.
- The page mixes privileges, analytics, health, and activity without a clear “Needs attention” work queue.
- A malware scan summary exists, but flagged scans and failed operations are not presented as direct operational links.
- The overview has no explicit empty/error state for each data group.

### Users — High

- Search is global rather than a clearly scoped users-table toolbar.
- The table includes User ID and uses dense inline actions instead of the requested name/email, role, status, joined date, last active, and consistent action menu structure.
- User detail is an inline block rather than a side panel or detail page and does not show status history.
- The `setFeedback` prop is unused and produces an ESLint warning.
- Pagination is page-number-only; it lacks range text, page-size selection, and previous/next controls.
- Loading, empty, and retryable error states are not table-specific.

### Software review — High

- The queue table does not include a dedicated vendor column, scan result/risk score column, or review detail workflow.
- Approval/rejection actions are row-level buttons without a software/version confirmation context for every decision.
- Rejection does not collect a reason.
- There is no two-column review detail with scan findings, checksum, audit report, and review timeline.
- Bulk reject/archive permission behavior is handled in page state rather than a reusable action/confirmation pattern.
- Review status and security scan status are visually combined in the same status area.

### Categories — Medium

- Category management has a bulk creation form, but the requested primary table columns (description and software count) are not present.
- Create/edit is not dialog-based; there is no edit workflow or deletion confirmation based on associated software count.
- The page does not provide clear loading, empty, error, and retry states for the category list.
- This section previously used separate Tailwind utility styling from the rest of the admin CSS, creating visual inconsistency.

### Transactions — High

- No admin transaction page or route is present in the inspected admin sections.
- No transaction table, filters, detail view, status badge, amount formatting, or supported export workflow is available.
- This must remain data-backed; no mock transaction data should be introduced.

### Logs, health, security, analytics — Medium

- Logs and events are separate concepts in the requirements but currently share a simplified event row model.
- Health and security sections exist, but their visual treatment was recently added as isolated components and needs consolidation into shared UI primitives.
- Analytics exports exist, but the report page is not aligned to a consistent page-header/toolbar structure.
- Tables across these sections do not consistently provide sticky headers, range pagination, sorting, or dedicated empty/error states.

## Duplicated or unused code

- Admin page composition currently owns too much state, filtering, pagination, export, confirmation, and rendering logic in one component.
- `Pill` is a generic status helper and should be replaced or wrapped by one semantic `StatusBadge` implementation.
- `admin-page.css` contains most admin UI primitives inline rather than reusable React/Tailwind components.
- ESLint identified an unused `setFeedback` prop in the users section.
- No dependency removal was performed during this audit; dependency usage must be checked before cleanup.

## Responsive risks

- No browser screenshots were possible because Chromium is not installed and the Playwright download timed out.
- Code inspection shows the current mobile layout reflows the sidebar instead of providing an off-canvas drawer.
- Tables intentionally use a minimum width and horizontal scrolling, but the important-column/pinned-column behavior required by the directive is not implemented.
- The 360px no-page-overflow requirement remains unverified.

## Proposed implementation order

1. Add Tailwind v4 semantic tokens in the global theme and remove admin-only raw styling dependencies incrementally.
2. Create shared UI primitives under the existing frontend structure for buttons, inputs, badges, tables, pagination, dialogs, page headers, empty states, skeletons, and toasts.
3. Consolidate the shell into grouped navigation, a sticky 56px header, responsive drawer behavior, and a consistent page header.
4. Refactor Software review first because it has the largest workflow gap.
5. Refactor Overview, Users, and Categories around the shared primitives.
6. Add only transaction UI that is supported by existing backend data.
7. Remove verified dead code and resolve lint warnings.
8. Re-run build, lint, tests, and Playwright screenshots after the browser runtime is available.

