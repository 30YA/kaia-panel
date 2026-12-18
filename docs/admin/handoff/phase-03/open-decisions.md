# Pending Backend decisions

| Decision | Mock behavior / proposal | Backend requirement and blocking scope |
| --- | --- | --- |
| D02 staff session | Local synthetic identities; production closed | Approve session transport, lifecycle and audit before remote use. |
| D15 authorization | Existing field-specific price/publish/archive grants | Approve roles, scopes, effective grants and revocation before exposing private data. |
| D16 identities, slug and SKU | Preserve Storefront IDs; immutable live slug and SKU, global case-insensitive SKU | Approve identity migration, redirect aliases, SKU canonicalization and reservation. |
| Category/collection links | One category, multiple collections | Validate active refs and agree stale/migration policy and archive visibility. |
| Variant lifecycle and prices | Atomic generation, no live topology edits, whole-object price overrides in TOMAN | Approve supported transitions, exact revision semantics and currency constraints. |
| Publication and live edits | Readiness checklist and saved protected Admin preview | Approve required content, rendition availability, protected Storefront preview and draft revisions. |
| Guide sharing | Assigned guide must cover active sizes; shared edits blocked | Agree compatible categories, versioning and reassignment. |
| D11 media | Asset metadata and ephemeral local preview; count-linked archive | Approve object storage, signed upload, scoped delivery/CDN, processing, malware checks and retention. |
| Concurrency and history | Product revision, atomic batch, preserved retained references | Approve ETags, idempotency, transaction boundaries, outbox audit and archive effects. |
| Inventory | No editable stock, unknown availability in Admin | Phase 04 to define authoritative quantity, location/reservations and lifecycle boundary. |
| SEO | No dedicated fields without source contract | Approve public metadata, canonical and social projection if needed. |

All decisions are Draft or Open.
