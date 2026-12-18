# Admin API contract registry

No Admin API operations have been approved. The [storefront OpenAPI 0.1.0-draft](../../backend-handoff/api/openapi.yaml) documents customer and provider operations. Existing template auth definitions and the local demo grid Route Handler carry no Admin API contract.

| Area | Earliest phase | State | Approval needed |
| --- | --- | --- | --- |
| [Staff sign-in, current session and logout](../authentication-foundation.md#proposed-admin-authentication-api) | 02-A | Draft, pending D02 and D15 approval | Backend, owner, security and platform |
| [Effective staff grants and authorization](../authorization.md#draft-backend-requirements) | 02-B | Draft session projection and enforcement rules pending D02/D15 approval | Backend, owner and security |
| [Categories and collections](catalog-taxonomy.md) | 03-A | Draft, pending approval | Backend, catalog and brand |
| [Product attributes and size guides](product-attributes.md) | 03-B | Draft, pending approval | Backend, catalog and owner |
| [Products, variants, pricing and media](../handoff/phase-03/README.md) | 03 | Draft, pending approval | Backend, catalog, finance and brand |
| [Inventory](../handoff/phase-04/inventory-api-contract.md) | 04 | Draft, pending approval | Backend and fulfillment |
| [Orders, fulfillment and shipments](../handoff/phase-05/order-api-contract.md) | 05 | 0.1.0 draft, pending approval | Backend, fulfillment, Finance, security and privacy |
| [Payments, refunds, reconciliation and settlements](finance.md) | 06 | 0.1.0 draft, pending approval | Backend, Finance, provider owner and security |
| Promotions and shipping | 07 | Awaiting draft | Backend, merchandising and fulfillment |
| Customers, support and returns | 08–09 | Awaiting draft | Backend, operations and privacy |
| Editorial, reviews and notifications | 10–11 | Awaiting draft | Backend, brand and privacy |
| Analytics, staff administration, settings and audit | 12–13 | Awaiting draft | Backend, owner, finance and security |

When proposed, each operation registers its contract reference and version, DTO/examples, required permissions, rules and acceptance checks, lifecycle state, owner, approval date and rollout dependency.

Phase 02-C consolidates the draft staff operations and authorization acceptance criteria in the [Backend handoff](../handoff/phase-02/README.md). Approval and integration remain pending.

[Phase 04 Inventory API operations](../handoff/phase-04/inventory-api-contract.md) are draft and pending Backend approval.
