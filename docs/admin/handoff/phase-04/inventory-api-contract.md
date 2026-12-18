# Draft Admin inventory API

Proposed mount /v1/admin. Use authenticated staff and resource scope. JSON count quantities use safe integers; timestamps are UTC RFC 3339. DTOs and commands below are backend draft projections of the [model](inventory-domain-model.md). Reads return scope-consistent records; public availability DTO must exclude physical, reservation, movement and count internals.

| Operation ID | Proposed method and path | Permission | Request → success and acceptance |
| --- | --- | --- | --- |
| getInventoryOverview | GET /inventory/overview | inventory.read | Scope → tracked, physical, reserved, available, low, out and unknown counts with disclosed coverage |
| listInventory | GET /inventory | inventory.read | Query → items, total, page, pageSize; combine filters and stable ties |
| getInventoryByVariantId | GET /inventory/{variantId} | inventory.read | Variant ID → InventoryRow; missing record returns unknown, absent Variant returns 404 |
| getProductStockProjections | GET /inventory/catalog-projection | inventory.read | Product IDs → scoped InventoryRows sharing the same stock snapshot |
| receiveStock | POST /inventory/{variantId}/receive | inventory.receive | Version, commandId, positive amount, note/reference → InventoryRecord; increment physical and append one movement with reserved preserved |
| adjustStock | POST /inventory/{variantId}/adjust | inventory.adjust | Version, commandId, increase/decrease/target, amount, reason, note/reference, confirmed → record; reject zero, unconfirmed reductions and reserved floor violations |
| updateLowStockThreshold | PUT /inventory/{variantId}/threshold | inventory.threshold.update | Version, commandId, nullable threshold → record; no quantity movement |
| listStockMovements | GET /inventory/movements | inventory.history.read | Search, variant, type, reason, actor, date range, sort/page → immutable paged movements |
| getStockMovement | GET /inventory/movements/{id} | inventory.history.read | ID → scoped Movement; mock detail uses list snapshot |
| listReservations | GET /inventory/reservations | inventory.reservations.read | Search, status, product, variant, expiry and page → read-only reservation projections |
| getReservation | GET /inventory/reservations/{id} | inventory.reservations.read | ID → scoped Reservation; mock detail uses list snapshot |
| listStockCounts | GET /inventory/counts | inventory.counts.read | Status, variant/page → scoped count page |
| getStockCount | GET /inventory/counts/{id} | inventory.counts.read | ID → count and lines, preserving opening versions |
| createStockCount | POST /inventory/counts | inventory.counts.create | CommandId, notes, 1–100 unique tracked Variant IDs → draft with captured quantities/versions |
| updateStockCount | PATCH /inventory/counts/{id} | inventory.counts.update | Count version, commandId, notes, lines with nullable actual/reason/note → draft, no stock change |
| applyStockCount | POST /inventory/counts/{id}/apply | inventory.counts.apply | Count version and commandId → applied immutable count; revalidate every captured version and write all movements atomically |
| cancelStockCount | POST /inventory/counts/{id}/cancel | inventory.counts.cancel | Count version and commandId → immutable cancelled count, no stock change |

Inventory query supports normalized Persian/ID/SKU search, product/category/collection/color/size, stock and publishing/variant status filters, SKU/available/updated sorting, stable Variant ties and one-based page with default 10/max 100. Accept safe bounded dates and ranges. Pagination also applies to movements, reservations and counts. Use [common errors](../../api/conventions.md) for 401/403/404, 422 invalid quantities/input, 409 hold/data/transition/duplicate-command conflicts, proposed 409/412 stale versions, and 503 storage service failures. Set no-store on sensitive responses. All mutations require authorization, durable replay and [transactional audit](concurrency-and-idempotency.md).
