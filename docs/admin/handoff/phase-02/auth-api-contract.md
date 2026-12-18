# Draft staff authentication operations

The proposed mount is /v1/admin. Operation IDs below are provisional. Frontend needs to start, resolve and end a staff session. Backend must select and approve authentication method, credential issuance, transport, lifetimes and renewal. No refresh, password reset or OTP operation is in this handoff. The [authentication foundation](../../authentication-foundation.md#proposed-admin-authentication-api) defines the shared DTO and candidate paths.

| Operation ID | Proposed method and path | Request | Success |
| --- | --- | --- | --- |
| adminLogin | POST /v1/admin/session | JSON { identifier: string, password: string } only if password sign-in is approved | 200 AdminSessionDto with the approved credential issuance mechanism kept outside the identity DTO |
| getCurrentAdminSession | GET /v1/admin/session | No body. Transport supplies staff credential. | 200 AdminSessionDto, private and no-store |
| adminLogout | DELETE /v1/admin/session | No body. Staff credential and approved origin/CSRF evidence as required. | 204 with no body; server revokes session and clears issued credential as applicable |

AdminSessionDto includes identity and an RFC 3339 UTC expiresAt. Identity includes opaque id, displayName, identifier, accountStatus, displayRole, roleIds and permissions. Projection and required fields await D15. The backend verifies staff audience and account state and returns effective permissions; the UI normalizes recognized values. Keep all authentication responses private and no-store.

| Operation | Authentication and session behavior | Draft errors | Acceptance and open decision |
| --- | --- | --- | --- |
| adminLogin | No prior staff session required. Apply approved origin and abuse controls. Successful sign-in issues a fresh session and invalidates pre-authentication session identifiers. | 401 INVALID_CREDENTIALS, 422 VALIDATION_FAILED, 429 RATE_LIMITED, 503 UPSTREAM_UNAVAILABLE | Valid permitted staff obtain a fresh session. Incorrect, disabled or customer credentials never establish one. D02 selects method, transport and issuance, and D15 approves disabled-account and enumeration behavior. |
| getCurrentAdminSession | Requires valid, unexpired, unrevoked staff session and an active account. Resolves identity and authoritative grants. | 401 AUTH_REQUIRED or SESSION_EXPIRED, 403 FORBIDDEN, 503 UPSTREAM_UNAVAILABLE | No data for inactive, expired, revoked or customer sessions. Grant changes are visible within the D15 policy. D02 defines expiry and renewal. |
| adminLogout | Scope revocation to the validated staff session; check origin and CSRF if applicable. | 403 FORBIDDEN, 503 UPSTREAM_UNAVAILABLE. Missing or expired session response awaits approval. | Reuse of revoked credentials fails. Agree whether repeated logout succeeds without a live credential and how global logout affects other devices or tabs. |

Use the [shared error envelope](../../api/conventions.md). A failed sign-in 401 stays in the login form. A protected-operation 401 invalidates or revalidates the current staff session under the approved contract, clears private data and returns to login when required. An authenticated 403 shows an appropriate permission denial and preserves the session. Map 422 to validated fields, 429 to safe retry guidance using Retry-After, network failures to recoverable transport feedback and 503 to service-unavailable feedback. Use known Persian labels and a neutral fallback with request ID. Never expose submitted secrets, backend stack details or sensitive identifiers through errors.
