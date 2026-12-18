# KAIA Admin orders and fulfillment · Phase 05

Draft version 0.1.0. The independent Admin client runs the synthetic workflow in development and tests. Backend operations, staff authorization and production readiness remain pending approval.

| Topic | Draft |
| --- | --- |
| Data and historical fields | [Order model](order-domain-model.md), [snapshots](order-snapshot-contract.md) |
| Wire operations and state | [API](order-api-contract.md), [transitions](order-state-machine.md) |
| Warehouse operations | [Fulfillment](fulfillment-contract.md), [shipments](shipment-contract.md), [cancellation](cancellation-contract.md) |
| Other domains | [Inventory](inventory-integration.md), [payment and refunds](payment-and-refund-boundary.md) |
| Enforcement | [Privacy](customer-privacy-requirements.md), [permissions](permission-requirements.md), [concurrency and idempotency](concurrency-and-idempotency.md) |
| Review and rollout | [Open decisions](open-decisions.md), [acceptance criteria](acceptance-criteria.md), [integration checklist](integration-checklist.md) |

References include [Storefront handoff](../../../backend-handoff/README.md), [Phase 02 staff authorization](../phase-02/README.md), [Phase 04 inventory](../phase-04/README.md) and [Admin API conventions](../../api/conventions.md). The Admin names and fixture states require a mapping to the approved Storefront and commerce lifecycle before integration.
