# Orders API draft · 0.1.0

Proposed mount `/v1/admin`. Review the [Admin API conventions](../../api/conventions.md) for wire and error conventions. Every row below requires a validated staff session with `orders.read`, the additional grant shown and authorized resource scope. Scope includes orders assigned to the staff member or their authorized operational location as approved under D15. Field projection applies before matching search, counting or returning data.

| Operation ID | Method and path relative to mount | Additional grant | Input → response |
| --- | --- | --- | --- |
| adminListOrders | GET `/orders` | — | Order filters and pagination → Page<OrderRow> and scoped metrics |
| adminGetOrder | GET `/orders/{orderId}` | Field grants | ID → OrderDetail |
| adminListFulfillment | GET `/orders/fulfillment` | `orders.process` | Order filters, lane, pagination → Page<OrderRow> and scoped metrics |
| adminListShipments | GET `/shipments` | `shipments.read` | Shipment filters and pagination → Page<Shipment> |
| adminGetShipment | GET `/shipments/{shipmentId}` | `shipments.read` | ID → scoped Shipment |
| adminGetOrderPickingPrint | GET `/orders/{orderId}/print/picking` | `orders.print` | ID → PickingDocument |
| adminGetOrderPackingPrint | GET `/orders/{orderId}/print/packing` | `orders.print`, `orders.customer_details.read` | ID → PackingDocument |
| adminListOrderEvents | GET `/orders/{orderId}/events` | Field grants | ID and pagination → Page<Event> |
| adminListOrderNotes | GET `/orders/{orderId}/notes` | `orders.notes.read` | ID and pagination → Page<Note> |
| adminStartOrder | POST `/orders/{orderId}/start` | `orders.process` | Command only → OrderDetail |
| adminSavePicking | PUT `/orders/{orderId}/picking` | `orders.pick` | Command and `picked: { itemId, quantity }[]` → OrderDetail |
| adminConfirmPacking | POST `/orders/{orderId}/pack` | `orders.pack` | Command and `packages` → OrderDetail |
| adminRegisterShipment | POST `/orders/{orderId}/shipments` | `orders.ship` | Command and `carrier, tracking, dispatchedAt` → OrderDetail + Shipment |
| adminUpdateShipment | PATCH `/orders/{orderId}/shipments/{shipmentId}` | `shipments.update` | Command and `carrier, tracking` → OrderDetail + Shipment |
| adminConfirmDelivery | POST `/orders/{orderId}/shipments/{shipmentId}/delivery` | `shipments.delivery.confirm` | Command and `source` evidence → OrderDetail + Shipment |
| adminRequestCancellation | POST `/orders/{orderId}/cancellation-requests` | `orders.cancel.request` | Command and `reason, note` → OrderDetail |
| adminExecuteCancellation | POST `/orders/{orderId}/cancellation` | `orders.cancel` | Command and `reason, note` → OrderDetail |
| adminAddOrderNote | POST `/orders/{orderId}/notes` | `orders.notes.create` | Command and `content` → Note and order version |
| adminRecordOrderIssue | POST `/orders/{orderId}/issues` | `orders.process` | Command and `reason, itemId?, note` → OrderDetail |
| adminResolveOrderIssue | POST `/orders/{orderId}/issues/{issueId}/resolve` | `orders.process` | Command and `resolution` → OrderDetail |

## Requests and projections

- Page query accepts a positive page number and page size 10, 20, 50 or 100 in the mock. `Page<T>` carries `items, total, page, pageSize`. Agree cursor support before adoption.
- Orders accept search (number, ID, historical SKU/name, and permitted customer or tracking fields), order/payment/fulfillment status, purchased method, inclusive UTC timestamp range and sort order. Shipments accept search (order, shipment, tracking and carrier), carrier, status and inclusive UTC dispatch range. Stable ID breaks timestamp ties. Queue defaults to oldest-first. Shipments default to newest dispatch.
- OrderRow carries identity, safe unit count, scoped customer display name, timestamps, order total, independent statuses, shipping method and derived queue/commitment and allowed actions. OrderDetail adds the [domain aggregate](order-domain-model.md), [purchase snapshots](order-snapshot-contract.md), effective allowed actions and current blockers. Shipment follows the [shipment model](shipment-contract.md).
- Event contains identity, kind, actor, time, before/after state and optional reason/reference/correlation; Note contains identity, content, author and creation time. These Admin projections are distinct from the customer DTO.
- PickingDocument includes order number and lines with historical SKU, name, color, size, required and picked units. PackingDocument includes order number, bounded recipient and delivery address, line quantities and historical line descriptors.
- Commands require an opaque idempotency key and expected aggregate version. Proposed JSON examples are `{"commandId":"staff-attempt-01","version":3,"packages":1}` for packing and `{"commandId":"staff-attempt-02","version":4,"carrier":"synthetic","tracking":"DEMO-17","dispatchedAt":"2026-12-16T08:00:00Z"}` for dispatch. The wire may use headers after agreement. Strictly reject extra fields and non-integer quantities. Text limits in the mock are 500 for free-text notes and evidence, 120 for carrier and 100 for tracking.

## Enforcement and verification

[Transition preconditions](order-state-machine.md) apply per command. Check current payment and commitment inside the transaction where required. Resolve nested IDs against the parent order. Scope and redact every response including retries. The Backend holds the authoritative eligibility and should supply machine-readable blockers. Draft errors are 400/422 invalid or ineligible, 401 missing staff identity, 403 forbidden, 404 missing or out of scope per disclosure policy, 409 version or idempotency conflict and 503 storage or downstream failure.

For successful commands, persist state, version, actor, timestamp, correlated event and idempotency receipt with required shipment or inventory changes. Reject incompatible replay, stale versions, unauthorized fields and partial success. Events preserve before/after state, reason and references without recipient contents. Audit restricted reads and print under the approved retention policy. Approve [transaction requirements](concurrency-and-idempotency.md), [privacy](customer-privacy-requirements.md) and [acceptance criteria](acceptance-criteria.md) together with this operation list. No HTTP endpoints are registered by this draft.
