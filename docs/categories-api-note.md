# Categories API and Project Note

Date: 19 Nov 2026
Scope: Categories management feature only

## Routing

The application uses React Router 7 with `createBrowserRouter` and `RouterProvider` in `src/app/router/app-router.tsx`. The admin console currently has one `/admin` route rendered inside `AdminShell`; sections are selected with the existing `/admin#section` hash convention.

A Categories section already exists at `src/pages/admin/ui/sections/categories-section.tsx`, but it currently supports bulk creation and listing only. It has no edit, delete, search, pagination controls, dialogs, or category-specific error handling.

Navigation currently uses React Router `Link` in `src/pages/admin/ui/admin-shell.tsx`.

## API client and authentication

The frontend uses `httpClient` from `src/shared/api/http-client.ts`.

- Axios base URL comes from the existing app configuration.
- Requests use `withCredentials: true`, preserving the existing authentication cookies and refresh flow.
- A 401 response invokes the existing refresh-cookie flow; refresh failure redirects to `/login`.
- No new token storage or authentication mechanism is required.

## Category endpoints

| Operation | Method and path | Request body/query | Response |
| --- | --- | --- | --- |
| List | `GET /api/v1/categories` | `limit` (1–200), `offset` (>=0), `include_deleted` | `CategoryPage[CategoryResponse]`: `items`, `total`, `limit`, `offset`, `has_next`, `has_prev` |
| Get | `GET /api/v1/categories/{category_id}` | UUID path parameter | `CategoryResponse` |
| Create | `POST /api/v1/categories` | `name`, optional `description`, optional `slug`, optional `parent_id` | `CategoryResponse`, HTTP 201 |
| Bulk create | `POST /api/v1/categories/bulk` | `{ categories: CategoryCreate[] }` | `CategoryResponse[]`, HTTP 201 |
| Update | `PATCH /api/v1/categories/{category_id}` | Any supported subset of `name`, `description`, `slug`, `parent_id` | `CategoryResponse` |
| Delete | `DELETE /api/v1/categories/{category_id}` | UUID path parameter | HTTP 204, soft delete |
| Restore | `POST /api/v1/categories/{category_id}/restore` | UUID path parameter | `CategoryResponse` |

List/get require an authenticated user. Create, update, delete, bulk create, and restore require the ADMIN role.

## Actual category fields

The backend schema supports:

- `id: UUID`, read-only
- `name: string`, required on create; backend max length 100
- `description: string | null`, backend max length 500
- `slug: string | null`, backend max length 50
- `parent_id: UUID | null`
- `created_at: datetime`, read-only
- `updated_at: datetime`, read-only
- `deleted_at: datetime | null`, read-only

The response does not include `softwareCount`. The existing repository has an internal software-count operation, but it is not exposed in `CategoryResponse`. The Categories UI will therefore not invent or display a software count unless the existing response is extended later; this task does not change the backend contract.

## Delete behavior

Deletion is a soft delete and is blocked when software is assigned to the category. The service raises `CategoryInUseError` with the assigned count and asks for reassignment/removal first. The UI can therefore disable deletion only when an exposed count is available; otherwise it must submit the delete request and map the server's in-use response to a clear error without guessing.

## Existing data and UI patterns

- Data fetching uses TanStack React Query.
- Existing category query: `useAdminCategories()` calls `GET /api/v1/categories?limit=200&include_deleted=true` and currently returns only `response.data.items`.
- Existing mutation: `useBulkCreateCategories()` calls the bulk endpoint and invalidates `['admin', 'categories']`.
- Existing shared UI includes Button, Input, Select, Textarea, Badge, Skeleton, EmptyState, ErrorState, and a toast event system.
- React Hook Form and Zod are already installed, but the current category form is controlled and simple. No new dependency is needed for this feature.
- The project uses Tailwind CSS v4 and semantic admin tokens in `src/app/styles/tokens.css`.
- A reusable admin `StatusBadge` already exists, but category rows do not need a status badge in the requested table.

## Resolved assumptions

- Name is required: confirmed.
- Description is optional: confirmed.
- Backend limits are name 100 and description 500, not the requested 60/250. The UI will use the backend contract rather than reject valid server-supported values.
- `softwareCount` is not returned: not available for this feature without an API change.
- Delete-in-use behavior is confirmed as blocked by the backend.
- Slug and parent ID exist in the API, but the requested page scope is name and description; they will not be added to the form unless existing category workflows require them.

