# Admin authentication foundation (02-A)

The login form calls the typed Admin authentication service. Demo instructions are supplied only by the local login page. The service selects the local mock in development and test. Admin identities are synthetic and independent of Storefront sessions. The mock stores only its identity ID and expiration in tab-scoped sessionStorage. It lasts 30 minutes, restores on reload, checks expiry on a timer and when the document regains attention, and removes the record on logout or expiry. The UI clears the in-memory React Query cache when the session ends or the identity or effective grants change. In-flight query requests are cancelled, and the shared useAPI path discards stale session results. Theme preferences use independent storage.

Use `demo-manager` or `demo-staff` with `kaia-demo`. Use `demo-disabled` with the same demo password to exercise disabled-account behavior. `/dashboard` is the only allowed return destination. The development guard delays rendering of the shell until session resolution. After login the destination must also be visible under the current grant policy. If no destination is authorized, login shows the access-denied state with logout. The browser record can be edited and the guard is for local UI development. Production blocks the administrative shell and dashboard on the server and displays an unavailable login page while the staff backend is absent. The local demo grid endpoint retains its own production gate.

Run `pnpm test:auth` for logic checks with the existing TypeScript compiler and Node test runner. No new dependencies are required.

## Proposed Admin authentication API

Transport-dependent operations are **pending Backend, owner and security approval**. D02 and D15 block production integration. All examples below are proposals under `/v1/admin`. A production adapter will use the approved existing data access infrastructure.

| Operation | Proposed request | Proposed success | Errors and authentication |
| --- | --- | --- | --- |
| Admin login | `POST /v1/admin/session`, JSON `{ identifier: string, password: string }` if password-based sign-in is selected | `200 AdminSessionDto`. Credential issuance is defined by the transport decision. | No prior staff session required. Apply approved origin and abuse controls. Draft errors include `401 INVALID_CREDENTIALS`, `422 VALIDATION_FAILED`, `429 RATE_LIMITED` and `503 UPSTREAM_UNAVAILABLE`. Approve disabled-account response and enumeration policy with security. |
| Current Admin session and identity | `GET /v1/admin/session`, no body | `200 AdminSessionDto` with private, non-cacheable response | Requires an active staff session, validated audience and enabled account. Draft errors `401 AUTH_REQUIRED` or `SESSION_EXPIRED`, `403 FORBIDDEN`, `503 UPSTREAM_UNAVAILABLE`. |
| Admin logout | `DELETE /v1/admin/session`, no body | `204`, empty body, revocation and credential cleanup as transport requires | Scope revocation to current staff session and validate origin/CSRF as applicable. Draft errors `403 FORBIDDEN` and `503 UPSTREAM_UNAVAILABLE`. Pending decision on repeated logout with absent/expired credentials. |

`AdminSessionDto = { identity: AdminIdentityDto, expiresAt: string }` where `expiresAt` is an RFC 3339 UTC timestamp. `AdminIdentityDto = { id: string, displayName: string, identifier: string, accountStatus: "active" | "disabled", displayRole: string, roleIds: string[], permissions: string[] }`. Approve identity projection and field visibility under D15. No credentials appear in this identity projection. If an alternate sign-in method is approved, the login request and response must be revised before implementation.

See [open decisions](open-decisions.md) for staff authentication method, transport, lifecycle and grant review. The mock resolves permission grants from fixture role IDs. For the future API adapter, permissions is the authoritative effective-grant projection from a validated staff session, pending D15 approval. See [authorization requirements](authorization.md).
