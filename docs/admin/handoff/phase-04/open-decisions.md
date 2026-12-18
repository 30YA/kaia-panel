# Pending decisions

| Decision | Mock behavior / proposal | Backend requirement and blocker |
| --- | --- | --- |
| D02 and D15 | Existing staff identity and separate stock/read/count grants | Approve transport, location scopes, roles, revocation and separation of duties before enabling production. |
| D16 and initialization | Stable Variant ID; unknown until opening receipt, one logical stock location | Approve migration, bootstrap and warehouse/location identity before real stock reads/writes. |
| D06 | Read-only holds, committed remains held; illustrative one-time shipment deduction | Agree reservation start, TTL, allocation, release authority, reconciliation and settlement vs fulfillment deduction before checkout. |
| D10 | No order, cancellation and return mutations | Approve compensations and inspected return restocking before fulfillment integration. |
| Threshold and adjustments | Nullable threshold, typed reasons, confirmed reductions | Approve threshold semantics, reason policy and archived-variant handling before operations. |
| Physical counting | Capture versioned baseline, atomic apply, immutable terminal rows | Approve approval workflow, recount approach, batch constraints and audit operations. |
| Concurrency and retention | Version and replay in one local snapshot | Approve transactions/locking, version wire format, key retention and durable movement audit. |

All rows remain open or draft.
