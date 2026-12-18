# Open decisions

| Decision | Owners | Approval needed |
| --- | --- | --- |
| D02 and D15 staff session and authorization | Backend, security, owner | Effective grants, location/resource scope, shipment and cancellation separation, sensitive reads and print audit. |
| D05 shipping and carrier | Fulfillment, finance, Backend | Methods, duplicate tracking scope, corrections, dispatch evidence, delivery source and split shipments. |
| D06 stock commitments | Fulfillment, finance, Backend | Authoritative order-to-hold link, expiry/consumption/release, deduction timing and transactional ownership. |
| D09 payment | Finance and Backend | Denomination, amount evidence, partial or late settlements, reconciliation and provider deduplication. |
| D10 order state and exceptions | Owner, operations, finance | Transition authority, cancellation reasons and approvals, rejection and expiry, post-dispatch exceptions and follow-up. |
| D14 privacy | Privacy, support and security | Search scopes, mask rules, view/print audit, retention and handling of recipient data. |
| D16 domain identifiers | Catalog and Backend | Stable purchase snapshot IDs and immutable catalog references across migration and removal. |

Also agree list pagination, time zone and sort invariants, aggregate version encoding, error shape, idempotency expiry, cross-service recovery and rollout compatibility. [Storefront decision register](../../../backend-handoff/open-decisions.md)
