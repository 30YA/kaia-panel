# Integration checklist

- [ ] Approve D02/D15, draft operation schemas, HTTP errors, grants, audit rules and deployment model.
- [ ] Add approved endpoint definitions to src/core/services/auth/apis.ts and register or replace the legacy scope in src/core/services/apis.ts. Use the existing useAPI/data-access infrastructure. Remove or scope the inherited HTTP 401 redirect to /auth/entry-screen and log only safe structured metadata before connecting staff traffic. Apply the approved distinction between login 401, protected-operation 401 and 403.
- [ ] Wire the real adapter at src/features/auth/service.ts. Map wire DTOs into src/features/auth/types.ts. Validate session and identity fields, convert UTC expiry and normalize only Backend-effective permission codes. Keep the fixture resolver confined to the mock adapter.
- [ ] Replace the unavailable login branch with the approved login form and keep demo instructions development-only. Adapt AuthProvider lifecycle to approved expiry, denial, rotation and revocation semantics. Keep cache writes scoped to the current session.
- [ ] Add server-side session and resource authorization near reads and writes before enabling production routes. Keep client guards for UX and recheck mutation grants at submission. Prove that unauthorized documents, server component payloads and APIs carry no private data.
- [ ] Run acceptance against the approved Backend and include appropriate browser-origin, rate limit, expiry, logout and role-change checks. Verify that demo credentials and mock records remain ineffective in production.
