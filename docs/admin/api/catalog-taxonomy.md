# Draft Admin Category and Collection API (03-A)

Proposed mount /v1/admin. These operations are pending Backend approval, D16 identifier and lifecycle review, D11 media decisions, and D02/D15 staff authorization. The storefront contract remains the public read model.

## Proposed DTOs

CategoryDto and CollectionDto carry opaque id, name, slug, description, image reference or null, status, sortOrder, productCount or null, createdAt, updatedAt and revision. CollectionDto also carries publishedAt or null. Timestamps on the wire use RFC 3339 UTC; historical data with unavailable dates may require a nullable projection. Product count is server-derived. The mutable Fields schema contains trimmed name (1–120 chars), canonical lowercase ASCII kebab-case slug (1–80), description (0–1000) and integer sortOrder (0–9999). Set image references only after D11 approval. Status, revision and memberships are not writable fields.

ListQuery includes search (0–100), status, page, pageSize, sortBy and sortDirection. ListResponse returns items, total, page and pageSize. Proposed default and maximum page sizes are 10 and 100. Normalize Persian name and slug search, allowlist sort fields sortOrder/name/updatedAt and use a stable ID tie-breaker. Clamp out-of-range pages to a valid page. Count and paginate after resource-scope filtering. Use a proposed If-Match/ETag revision on update, publish and archive. Exact wire revision mechanism and 409 vs 412 are pending approval.

| Operation ID | Method and proposed path | Required permission | Request → response | Acceptance and audit |
| --- | --- | --- | --- | --- |
| listAdminCategories | GET /v1/admin/categories | categories.read | ListQuery → 200 Category list | Stable paging, normalized search and status filters; scoped read. |
| getAdminCategory | GET /v1/admin/categories/{id} | categories.read | Opaque ID → 200 CategoryDto | Valid ID resolves a scoped resource. |
| createAdminCategory | POST /v1/admin/categories | categories.create | Fields → 201 CategoryDto | Valid unique slug starts active; audit creation. |
| updateAdminCategory | PATCH /v1/admin/categories/{id} | categories.update | ID, revision, Fields → 200 CategoryDto | Active row editable; slug remains fixed; audit changed fields. |
| archiveAdminCategory | POST /v1/admin/categories/{id}/archive | categories.archive | ID and revision, empty body → 200 CategoryDto | Only active categories with confirmed zero linked products; audit transition. |
| listAdminCollections | GET /v1/admin/collections | collections.read | ListQuery → 200 Collection list | Stable paging, normalized search and status filters; scoped read. |
| getAdminCollection | GET /v1/admin/collections/{id} | collections.read | Opaque ID → 200 CollectionDto | Valid ID resolves a scoped resource. |
| createAdminCollection | POST /v1/admin/collections | collections.create | Fields → 201 CollectionDto | Valid unique slug starts draft; audit creation. |
| updateAdminCollection | PATCH /v1/admin/collections/{id} | collections.update | ID, revision, Fields → 200 CollectionDto | Draft/published fields editable within status rules; published slug remains fixed; audit changes. |
| publishAdminCollection | POST /v1/admin/collections/{id}/publish | collections.publish | ID and revision, empty body → 200 CollectionDto | Only complete draft becomes published; require nonempty description at minimum, validate media/references per approved policy, set server publication time and audit. |
| archiveAdminCollection | POST /v1/admin/collections/{id}/archive | collections.archive | ID and revision, empty body → 200 CollectionDto | Only draft or published rows with confirmed zero linked products; retain historical publication timestamp and audit. |

Use the [shared error envelope](conventions.md). 401 for missing/expired staff session, 403 for denied action, 404 for absent or concealed resource, 422 for invalid fields, 409 for uniqueness or lifecycle conflict, and a reviewed 409/412 schema for stale revisions. Proposed codes include DUPLICATE_SLUG, STALE_REVISION, INVALID_TRANSITION, SLUG_LOCKED and LINKED_PRODUCTS. Enforce uniqueness, revision, change and audit atomically. Audit actor, action, resource ID, timestamp, change and request ID with safe redaction. Avoid cascading product writes or hard deletion. Surface stale updates with refresh and review, preserving the user's input.

Decide flat vs hierarchical catalog, global vs per-resource slug uniqueness, redirect and alias ownership, archived reference visibility and replacement, publication completeness, membership counting and status scope, asset IDs/renditions and idempotent retry or version preconditions before approval.
