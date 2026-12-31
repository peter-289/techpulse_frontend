# Public pages audit

## Routes and current implementation

- `/` is registered in `src/app/router/app-router.tsx` and renders `LandingRoute` from `src/pages/auth/model/auth-route-components.tsx`, which delegates to `LandingRoutePage` in `src/pages/public/landing/ui/landing-route-page.tsx`.
- `/login` renders `LoginRoutePage` from `src/pages/auth/login/ui/login-route-page.tsx`.
- `/register` renders `RegisterRoutePage` from `src/pages/auth/register/ui/register-route-page.tsx`.
- Forgot-password, check-email, password-reset, and email-verification routes also exist and are outside this redesign's page scope.
- The current landing and auth pages use legacy CSS (`landing.css` and `auth.css`), shared `Button`/`Card` primitives, and route-level wrappers. The current landing page contains a hero, product/security explanation, workflow content, audience content, FAQ-like content, CTA, and footer, but uses gradients, translucent surfaces, shadows, and decorative styling that do not match the new brief.
- The current login form submits `username` and `password`; the registration form submits `full_name`, `username`, `email`, and `password`, then presents an email-verification state. Existing form behavior must be preserved while the visual structure changes.

## Authentication contract

The frontend uses `src/shared/api/http-client.ts`, an Axios client with `withCredentials: true`. The backend sets HttpOnly access and refresh cookies on successful login; the frontend does not store tokens in a new client-side location.

- Login: `POST /api/v1/auth/login`, `application/x-www-form-urlencoded` body with `username` and `password`. Backend response is `ProfileResponse` with `user_id`, `token_type`, `role`, and an optional access token only when server configuration exposes it. Cookies are set by the response.
- Session restoration: `GET /api/v1/users/me`. After login, the frontend loads this profile and redirects admins to `/admin` and other users to `/workspace/overview`. Existing `location.state.from` behavior is preserved by the current route wrapper.
- Logout: `POST /api/v1/auth/logout`.
- Refresh: `POST /api/v1/auth/refresh`, driven by the Axios 401 interceptor and refresh cookie.
- Registration: `POST /api/v1/users`, JSON body with `full_name`, `username`, `email`, `password`, and optional `gender`. The response is `UserResponse`, including user identity/timestamps and a verification message. The backend queues a verification email after account creation.
- Registration errors are returned through the existing exception handlers as `{ "detail": "..." }`; duplicate users map to conflict responses and password/domain failures map to validation/domain responses.
- Password reset exists at `/api/v1/auth/password-reset/requests` and `/api/v1/auth/password-reset/confirm`.
- Email verification exists at `/api/v1/auth/verify`, `/api/v1/auth/verify-page`, and the frontend email-verification flow, including resend at `/api/v1/auth/email-verification/resend`.
- No social sign-in endpoint or frontend flow was found.

## Verified registration rules

The backend currently enforces a password of at least 8 characters containing at least one digit, uppercase letter, and lowercase letter. The API accepts `full_name`, `username`, `email`, `password`, and optional `gender`; it does not accept a vendor account type or company name. The redesign must not add those fields to the request. The requested 12-character minimum is not a backend rule and is therefore left unresolved rather than presented as a requirement.

## Existing design assets

- Inter/system UI is already used across the product.
- Shared primitives exist in `src/shared/ui`: Button, Card, Input, Textarea, Select, Badge, Segmented, state components, and toast infrastructure.
- Design variables are centralized in `src/app/styles/tokens.css`, including the current admin and legacy product palettes. The public-page redesign will reuse semantic tokens and add only the minimum missing shared marketing/auth tokens.
- No existing standalone SampleReport component was found. The redesign will create one shared HTML report component for landing and auth brand surfaces.

## Claims and open items

The backend and existing UI support software metadata, versions, artifacts, security pages, purchase/download workflows, email verification, and third-party payment references. Exact sandbox observation fields, threat-intelligence behavior, analysis timing, supported upload file types, suspicious/malicious publication policy, refunds, vendor payouts, fees, and legal-page routes were not established by the inspected public-page/auth code. Those claims remain marked `[CONFIRM]` in `landing-copy.md` and will not be invented in the UI.
