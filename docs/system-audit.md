# Techpulse system audit

Audit date: 20 Nov 2026

This audit is read-only. No dashboard or shared-page styling was changed while producing it.

## Route inventory

| Route | Role | Purpose | Archetype | Current problems / migration notes |
| --- | --- | --- | --- | --- |
| `/` | Public | Marketplace and verification introduction | Marketing | Recently moved to the new restrained reference style; legacy landing CSS still exists but is no longer imported by the page. |
| `/login` | Public | Username/password sign-in | Form | Recently moved to shared AuthLayout; auth form still uses legacy contract field `username`, not email. |
| `/register` | Public | Account creation and email-verification handoff | Form | Recently moved to shared AuthLayout; backend supports only full name, username, email, password, and optional gender. |
| `/forgot-password` | Public | Request password reset email | Form | Uses legacy auth CSS and duplicated auth layout; should migrate after the primary auth pages. |
| `/check-email` | Public | Password-reset/check-email confirmation | System/form | Uses legacy auth CSS and a one-off panel. |
| `/password-reset/:token` | Public | Set a new password | Form | Uses legacy auth CSS; token and error states need shared form/alert components. |
| `/email-verification` | Public | Verify an account from a token | System/form | Uses legacy auth CSS; should use the shared AuthLayout and feedback primitives. |
| `/workspace/overview` | Buyer/vendor | Authenticated workspace overview | Dashboard | Uses `WorkspaceShell`, legacy CSS, hard-coded presentation metrics in parts of the page, and mixed card/stat patterns. Data source and role-specific availability need separation. |
| `/workspace/softwares` | Vendor | Vendor-owned software list | List | Table/list behavior and controls are page-specific; needs shared DataTable, statuses, pagination, and URL-backed filters where supported. |
| `/workspace/discover` | Buyer/vendor | Software registry/discovery | Marketplace list | Uses a separate table/filter implementation and raw Tailwind/slate styling; needs marketplace list archetype and shared verdict/status rendering. |
| `/workspace/upload-software` | Vendor | Create a software submission | Form | Complex form with upload and schema logic; uses React Hook Form and one-off CSS. Highest functional risk during visual migration. |
| `/workspace/upload-version` | Vendor | Upload a new software version | Form | Separate upload page and layout; should share form sections, file dropzone, progress, and validation primitives. |
| `/workspace/versions` | Vendor | Version list | List | Uses workspace section components but not the shared system table/status primitives. |
| `/workspace/artifacts` | Vendor | Artifact list | List | Uses bespoke workspace section table and controls; download actions need shared loading/error feedback. |
| `/workspace/security` | Vendor/admin-capable workspace user | Security/verification information | Detail/list | Security result presentation is not centralized with the landing SampleReport/StatusBadge. |
| `/workspace/audit` | Vendor/admin-capable workspace user | Audit events | List | Uses bespoke filter/table styles and local category/status presentation. |
| `/workspace/analytics` | Vendor/admin-capable workspace user | Analytics view | Dashboard/report | Uses Recharts and local cards/controls; chart semantics and empty states are not standardized. |
| `/workspace/settings` | Authenticated user | Workspace settings | Settings/account | Uses `SectionPageHeader` and `SectionCard`; forms and control dimensions differ from the new public/auth system. |
| `/workspace/software/:softwareId` | Authenticated user | Software detail | Detail | Uses route-specific CSS and a bespoke detail layout; security report, status, and metadata need shared primitives. |
| `/workspace/software/:softwareId/versions/:version` | Authenticated user | Version detail | Detail | Uses route-specific CSS; should share detail layout and code/checksum presentation. |
| `/workspace/plans` | Authenticated user | Plans | Marketplace/account | Route exists but exact buyer/vendor capabilities and data contract need confirmation before redesign. |
| `/workspace/checkout` | Authenticated user | Payment checkout | Marketplace checkout | Third-party payment flow must remain untouched functionally; visual shell and processing/result states can migrate after API contract review. |
| `/workspace/admin` | Admin | Legacy admin entry redirect | System/redirect | Redirects to `/admin`; keep for compatibility. |
| `/admin` and hash sections | Admin | Admin overview, users, software, categories, analytics, logs, events, notifications, settings, profile, health, security | Dashboard/list/detail/settings | Uses a separate `AdminShell`, legacy `admin-page.css`, old monolithic `AdminPage`, and duplicate controls. Categories is newer but still has custom dialogs/table markup. |
| `/workspace/software-details` | Authenticated user | Legacy state-carrying software redirect | System/redirect | Compatibility redirect; do not redesign separately. |
| `/workspace/version-details` | Authenticated user | Legacy state-carrying version redirect | System/redirect | Compatibility redirect; do not redesign separately. |
| `*` | Public | Redirect unknown paths to landing | System | No dedicated 404 page exists; adding one requires route behavior change and should be a separate approved decision. |

Buyer-specific public marketplace routes are not present as a separate top-navigation application. The existing `/workspace/discover`, checkout, plans, and authenticated overview routes are the closest buyer-capable surfaces. No unregistered buyer route set was found.

## Existing foundation

### Tokens and fonts

`src/app/styles/tokens.css` is the central stylesheet and already exposes semantic admin tokens through Tailwind v4 `@theme`. It also contains older `lp-*`, `tp-*`, `adm-*`, HSL, spacing, and radius variables. The new public pages use the admin semantic tokens, while many workspace pages still use legacy `lp-*`, `tp-*`, and page-local CSS variables. Inter/system UI is the effective font stack; no self-hosted font asset was found.

The target token values are mostly present for the new admin palette. Gaps include a single public/workspace semantic namespace, chart tokens, z-index tokens for all shells, and a single overlay shadow. Existing legacy tokens also permit radii and shadows outside the new specification.

### Shared UI components

Existing shared primitives under `src/shared/ui`:

- Button, Card, Input, Textarea, Select, Badge, Segmented
- DataTable
- Skeleton, LoadingState, ErrorState, EmptyState
- FeedbackMessage and Toast infrastructure

Additional local or duplicate primitives exist in admin and workspace code: `StatusBadge`, `Pill`, `SectionCard`, `StatCard`, `StatGrid`, `SectionPageHeader`, bespoke table markup, page-local buttons, modal markup, and auth/landing CSS controls. `SampleReport` exists under `components/marketing` and is now shared by public/auth pages, but it is not yet connected to a domain `SecurityReport` component.

### Styling duplication and inconsistency

- `src/pages/admin/ui/admin-page.css`, `src/widgets/workspace-shell/ui/workspace-shell.css`, `src/pages/workspace-sections/ui/section-page.css`, `src/pages/auth/ui/auth.css`, and feature-specific CSS each define controls, surfaces, radii, shadows, colors, and responsive behavior.
- Buttons range from 32px to 48px and use gradients, shadows, arbitrary Tailwind values, or local CSS.
- Tables are implemented independently in admin sections, workspace sections, software registry, audit, artifacts, and users.
- Status colors are represented by admin `StatusBadge`/`Pill`, workspace local classes, legacy `lp-*` statuses, and raw Tailwind colors. There is no application-wide status map.
- Cards and panels use radii from 6px to large rounded values and shadows outside the one-overlay-shadow rule.
- Workspace and legacy CSS contain gradients, backdrop filters, decorative shadows, and hover transforms that conflict with the target system.
- Dialogs, confirmation UI, and form fields are not yet consolidated. Categories currently contains custom dialog components.

## Data and state patterns

- TanStack React Query is used for entity/API queries and mutations, including admin dashboard data, categories, uploads, audit, and software resources.
- The shared Axios client is `src/shared/api/http-client.ts`, with `withCredentials`, a 15-second timeout, cookie-based auth, and a 401 refresh interceptor.
- Some older workspace pages use direct Axios calls or local state rather than query hooks.
- Recharts is installed and used for workspace analytics and admin analytics. Charts currently use local data transformations and do not consistently provide text alternatives or standardized empty states.
- Zustand stores session and theme state. React Hook Form and Zod are used in auth and upload forms.

## Dashboard data currently available

### Admin

`useAdminDashboardData` requests:

- `/api/v1/admin/overview?days=30`
- `/api/v1/admin/users?limit=30`
- `/api/v1/admin/software/packages?limit=30`
- `/api/v1/admin/software/summary`
- `/api/v1/admin/alerts`
- `/api/v1/admin/audit-events`

The current mapping provides user rows, software package rows, alerts, audit rows, summary data when returned, and derived daily user/download/session series. It does not prove that revenue, transaction totals, scan-verdict counts, or complete submission history are available. The redesigned admin dashboard must show only returned summary fields and derived counts from loaded records.

### Vendor / authenticated workspace

The workspace overview and software APIs expose software, versions, artifacts, security, audit, analytics, and upload data through existing query hooks and direct calls. The audit did not find a complete verified sales/earnings endpoint in the frontend inventory. Sales and earnings must therefore remain omitted unless the backend contract is confirmed.

### Buyer

The existing registry/discover, checkout, plans, and authenticated workspace routes indicate buyer capabilities, but a dedicated purchase-library dashboard data contract was not identified during this pass. A buyer dashboard should be limited to data returned by those existing endpoints; no new buyer metrics should be fabricated.

## Migration order and risk

| Phase | Scope | Risk | Reason |
| --- | --- | --- | --- |
| 1 | Token consolidation, shared Button/Input/FormField/StatusBadge/StatBlock/PageHeader, system audit | Medium | Wide visual impact; preserve legacy aliases while migrating. |
| 2 | Admin shell and admin dashboard overview | Medium | Admin is isolated behind role guards, but current hash navigation and data mapping are monolithic. |
| 3 | Workspace shell/header/sidebar and workspace overview | High | Shared by most authenticated pages and contains role-dependent navigation. |
| 4 | Low-risk list pages: versions, artifacts, audit, software registry | Medium | Mostly presentation changes, but pagination/filter behavior must remain intact. |
| 5 | Software/version detail and security report | High | Security information and download actions are sensitive; preserve contracts and access checks. |
| 6 | Upload software/version forms | High | File upload, checksum, validation, progress, and mutation behavior must not regress. |
| 7 | Analytics and checkout/plans | High | Charts and payment state transitions require real-data and server-confirmation handling. |
| 8 | Settings/account, auth auxiliary pages, system error pages | Medium | Mostly form/layout migration; preserve password reset and verification flows. |
| 9 | Cleanup and verification | Medium | Remove only proven-unreferenced CSS/components after migration; run typecheck, lint, tests, browser screenshots, axe, and Lighthouse. |

## Baseline verification

- `npm run typecheck`: passed after the current public-page work.
- `npm run build`: passed after the current public-page work; Vite emits existing Zod annotation warnings.
- `npm run lint`: currently fails on pre-existing admin/category accessibility errors and warnings, plus any remaining legacy rules. These failures must be tracked rather than silently ignored during migration.
- Browser screenshot, axe, and Lighthouse verification were not run in this environment. Playwright browser availability must be established before claiming visual verification.

## Scope decisions

- The landing, login, registration, and Categories pages are treated as the current visual reference and are not being redesigned in this audit phase.
- Backend contracts and business logic will not change.
- No buyer-only role pages will be invented where the route/API does not exist.
- The existing `/workspace/admin` compatibility redirect and legacy detail redirects remain untouched.
