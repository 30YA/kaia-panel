# Draft admin product API

Proposed mount /v1/admin. All reads and writes require an authenticated staff session plus resource scope. ProductDto contains opaque ID, slug, name, categoryId, collectionIds, optional sizeGuideId, lifecycle, revision, timestamps, content, variants and price/media projections. The backend may split large Variant/Media projections from list responses. GeneralInput contains name, canonical unique kebab-case slug, active category ID, unique published collection IDs and nullable compatible size-guide ID. ContentInput contains plain description, designNote, specifications as label/value pairs and care strings.

| Operation ID | Proposed method and path | Permission | Request → response | Acceptance and audit |
| --- | --- | --- | --- | --- |
| listAdminProducts | GET /products | products.read | Search/name/slug/ID/SKU, category, collection, status, sort, page, pageSize → items, total, page, pageSize | Search normalized Persian, sort by name/update/derived price, stable ID ties, default 10 and max 100. |
| getAdminProduct | GET /products/{id} | products.read | ID → ProductDto | Return scoped saved snapshot; absent IDs return 404. |
| createAdminProduct | POST /products | products.create | GeneralInput → 201 ProductDto | Create empty draft with stable ID; validate uniqueness and dependency scope; audit. |
| updateAdminProductGeneral | PATCH /products/{id}/general | products.update | GeneralInput and revision → ProductDto | Reject unsafe live category/slug changes, stale versions and incompatible guides; audit fields changed. |
| updateAdminProductContent | PATCH /products/{id}/content | products.update | ContentInput and revision → ProductDto | Preserve pricing, variants and lifecycle; require description for live product; audit changes. |
| checkAdminProductPublication | GET /products/{id}/publication | products.read | ID → readiness checks | Report missing data and warnings from authoritative validators. |
| publishAdminProduct | POST /products/{id}/publish | products.publish | Revision → ProductDto | Revalidate atomically, set timestamp and audit. |
| archiveAdminProduct | POST /products/{id}/archive | products.archive | Revision → ProductDto | Preserve history and audit effect and reason. |

[API conventions](../../api/conventions.md) cover the shared error envelope. Draft errors include 401/403, 404, 422 invalid payload or references, 409 duplicate identifiers/dependencies/status and 409/412 stale revision. Prefer If-Match/ETag, atomic writes and an agreed idempotency key for creates and commands. On conflict preserve unsaved input, reload the current record and require review. Do not retry blind. Check field permissions independently. Review minimum draft and publication fields, published revision editing and protected preview transport with Backend.
