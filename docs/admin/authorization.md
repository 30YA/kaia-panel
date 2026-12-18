# Admin authorization foundation (02-B)

The [permission registry](../../src/features/auth/authorization/permissions.ts) defines the typed resource.action vocabulary. Publishing, price changes, stock adjustments, reconciliation, refund request and approval, sensitive customer reads and export, staff administration, role changes and audit access have separate grants. Future feature grants describe contracts only.

The mock adapter resolves each active fixture's role IDs through the [draft role definitions](../../src/features/auth/authorization/mock-roles.ts), unions known grants and removes duplicates. Version 1 session records are discarded. Version 2 stores fixture ID and expiry only and resolves grants afresh on restoration. The mock password is kaia-demo. The demo-manager fixture is an Administrator, demo-staff is an Inventory Manager, and demo-no-access has no roles.

| Mock role | Grants |
| --- | --- |
| Owner | All explicit registry permissions in development and test |
| Administrator | Ordinary catalog, fulfillment, promotion and shipping operations and selected reads. No default role administration, refund or sensitive customer data grants. |
| Catalog Manager | Product, category, collection and media operations. Price and inventory adjustments are separate grants. |
| Inventory Manager | Product read, inventory read, adjustment and stock history |
| Fulfillment Operator | Order read, process and ship |
| Finance Operator | Order read, payment read and reconciliation, refund read and request |
| Support Agent | Essential order/customer read, ticket read and reply, return read and review |
| Content Editor | Content read, create, update and publish, plus media read, upload and update |
| Analyst | Dashboard and analytics read |

All listed mock roles include dashboard read. The matrix awaits owner, security and Backend approval under D15. The production adapter will take effective permissions only from a validated staff session response and normalize recognized codes. Role IDs and display names must never add permissions to a backend response. Unknown roles add no grants. Unknown codes, wildcards, absent or inactive identities, invalid or expired sessions, empty policies, and policies containing an unknown code deny access.

## UI integration

Authentication resolves a staff identity and active session first. Authorization checks session expiry, account status and effective grants. The usePermissions hook reads the existing auth context and exposes single, all and any checks. All and any policies both require a nonempty list of known codes. RoutePermissionGuard runs inside AuthGuard and displays a denial state with an authorized destination or logout. This client-side denial can be rendered on an HTTP 200 response in development.

Dashboard uses the same dashboard.read requirement as its navigation item. Sidebar and page search share the filtered registry. A denied or unavailable parent hides its subtree, and empty groups disappear.

For future actions, wrap the control in PermissionGate and recheck the same permission with can, canAll or canAny inside the event handler immediately before calling the mutation. The backend must enforce the action and resource scope independently and check private data before reading, serializing or returning it. Scope query keys to the relevant identity and clear caches on logout, expiry or a change of identity or effective grants. Theme preferences remain independent.

## Draft Backend requirements

The [current-session draft](authentication-foundation.md#proposed-admin-authentication-api) must provide an active staff identity, staff audience validated by the server, account status, opaque staff and role IDs, UTC expiry and effective permission codes. At every protected read or mutation the backend validates session, revocation, active account, action permission and object scope before returning data, counts, exports or mutation results. Keep sensitive operations and access-grant changes auditable. Missing, invalid, expired or revoked staff credentials map to 401. A valid staff session lacking the required grant or scope maps to 403. Approve concealment responses, stable machine codes and correlation identifiers with Backend.

D02 and D15 are open. Agree session transport and expiry, single or multiple roles, custom roles, direct assignments, the effective-grant schema, enforcement scopes, grant-change propagation, revocation and authorization errors. Define how active sessions and caches lose access when account status or grants change. Require backend enforcement before connecting production data. Production keeps the Phase 02-A server-side block.

Phase 03-B adds draft attributes.read/create/update/archive grants for Color, Size and Size Guide. The mock Administrator and Catalog Manager receive all four. Owner receives them through the explicit registry. Other mock roles receive none. D15 approval remains pending. [Attribute API draft](api/product-attributes.md)
