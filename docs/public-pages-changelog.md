# Public pages redesign changelog

## Added

- `components/marketing/marketing-header.tsx`: responsive marketing header and footer.
- `components/marketing/sample-report.tsx`: shared HTML sample security report used by landing and auth pages.
- `features/auth/ui/auth-layout.tsx`: shared two-column authentication layout with subtle grid layer.
- `docs/public-pages-audit.md`: verified route, auth, registration, and feature audit.
- `docs/landing-copy.md`: reviewed copy with unresolved product claims marked `[CONFIRM]`.

## Replaced

- Replaced the legacy landing composition with a restrained marketplace page containing hero, product evidence, workflow, security verdicts, buyer/vendor sections, FAQ, CTA, and footer.
- Replaced the login and registration compositions while preserving their existing API calls, cookie authentication, verification flow, and redirect callbacks.

## Deliberately not added

- Buyer/vendor account-type fields and company name: the registration API does not accept them.
- Remember-me: no backend support was found.
- Social sign-in: no endpoint or existing flow was found.
- Pricing/commission table, exact analysis timing, supported file types, refund policy, and suspicious/malicious publication policy: facts were not verified.

## Deletions

- No source files were deleted outside the two replaced page components. Legacy stylesheet files remain because other auth/public code may still reference shared selectors; they were not removed without a complete reference audit.
