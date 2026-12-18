# Draft Admin Product Attributes and Size Guides (03-B)

Proposed mount /v1/admin. No Runtime endpoints are registered. D02 and D15 staff integration and D16 catalog identity decisions remain open.

## Storefront compatibility

The [Storefront type reference](../../backend-handoff/reference/types/storefront-types.md) and [Variant schema](../../backend-handoff/api/openapi.yaml) expose color enum keys and size codes on variants. The mock preserves black, bone, cream, olive, charcoal and S/M/L/XL from the source fixtures. The Storefront color hex projects to Admin hexCode. Color and size IDs are stable and distinct from editable slug and code for newly created mock records. Product and variant references remain read-only in this phase.

The Storefront detail SizeGuide projects fit and an array keyed by ProductSize with chest, length, shoulder and sleeve. The Admin draft uses stable measurement IDs and selected category and size IDs, cm and garment basis. A future adapter projects approved size IDs to public size codes and measurement keys to the Storefront fields. Agree how fit and incomplete column sets map before integrating. The handoff does not include attributable measurement tables or guide-to-product associations. The guide registry starts empty and has no invented measurements.

## DTOs and lifecycle

Each DTO includes opaque id, active/archived status, read-only usageCount (integer or null), UTC timestamps and integer revision. Color adds name, slug, uppercase hexCode and sortOrder. Size adds code, displayName, description and sortOrder. A guide includes name, description, compatibleCategoryIds, measurementUnit (cm), measurementBasis (garment), measurements (id, key, label and sortOrder), rows (sizeId and values keyed by measurement ID) and measurementInstructions. If existing source dates are unavailable, projected dates may be null.

Input DTOs include only editable fields. Trim names and canonicalize HEX and size codes. Allow duplicate HEX for different slugs. Slug and code remain unique within each resource, including archived entries. Reject empty, duplicate or unrecognized guide references, nonpositive or nonfinite measurements and incomplete tables. Two decimal places is the mock precision proposal. A change to a column label or ordinal preserves the column ID and stored measurements. When category associations are supplied they must reference active categories; an empty selection makes no compatibility claim. Every size row must reference an active size. Category references use the existing scoped catalog read permission in the mock pending a Backend reference projection.

Create active, then archive only if usage is confirmed zero. Variant counts derive from the twelve Storefront products, and size usage also includes retained guide references, including archived guides. The mock does not attach guides to products. Real unknown or positive guide usage blocks edits and archive pending a safe shared-update policy. Existing view/edit links do not grant editing privilege. Slugs and size codes with positive or unknown dependencies are locked. Never cascade deletion or modify downstream product history.

## Draft operations

Path variables below follow the mount above. Lists accept search, status, page, pageSize, sortBy and sortDirection, and guide lists also accept categoryId. Responses are items, total, page and pageSize. Default size 10, maximum 100, stable ID tie-breaker. Search normalizes Persian plus resource code or HEX where applicable. Updates and archive use a proposed If-Match/ETag revision. Stable errors, retry and exact wire conflict semantics await approval.

| Operation ID | Method and path | Permission | Request → success | Acceptance and audit |
| --- | --- | --- | --- | --- |
| listAdminColors | GET /colors | attributes.read | List query → 200 color page | Search normalized name, slug and HEX; return scoped results. |
| getAdminColor | GET /colors/{id} | attributes.read | ID → 200 ColorDto | Resolve stable ID with derived counts. |
| createAdminColor | POST /colors | attributes.create | Color fields → 201 ColorDto | Normalize HEX, enforce unique slug, audit creation. |
| updateAdminColor | PATCH /colors/{id} | attributes.update | ID, revision, color fields → 200 ColorDto | Reject stale edits and dependent slug change; audit update. |
| archiveAdminColor | POST /colors/{id}/archive | attributes.archive | ID and revision → 200 ColorDto | Confirm no variant dependency, then audit transition. |
| listAdminSizes | GET /sizes | attributes.read | List query → 200 size page | Sort by display order by default, return scoped data. |
| getAdminSize | GET /sizes/{id} | attributes.read | ID → 200 SizeDto | Output includes variant and retained-guide usage. |
| createAdminSize | POST /sizes | attributes.create | Size fields → 201 SizeDto | Enforce unique normalized code; audit creation. |
| updateAdminSize | PATCH /sizes/{id} | attributes.update | ID, revision, size fields → 200 SizeDto | Reject stale edits and dependent code change; audit update. |
| archiveAdminSize | POST /sizes/{id}/archive | attributes.archive | ID and revision → 200 SizeDto | Confirm no variant or guide dependencies; audit transition. |
| listAdminSizeGuides | GET /size-guides | attributes.read | Guide list query → 200 guide page | Apply category and status filters to scoped results. |
| getAdminSizeGuide | GET /size-guides/{id} | attributes.read | ID → 200 SizeGuideDto | Preserve IDs and complete values in projection. |
| createAdminSizeGuide | POST /size-guides | attributes.create | Guide fields → 201 SizeGuideDto | Verify active references and complete positive table; audit creation. |
| updateAdminSizeGuide | PATCH /size-guides/{id} | attributes.update | ID, revision, guide fields → 200 SizeGuideDto | Reject stale, incompatible or shared edits pending policy; audit changes. |
| archiveAdminSizeGuide | POST /size-guides/{id}/archive | attributes.archive | ID and revision → 200 SizeGuideDto | Only confirmed-unused guide is archivable; retain references and audit. |

Use the [shared error envelope](conventions.md) for 401/403/404, 422 validation, 409 duplicate/dependency/lifecycle, 409 or 412 revision conflict and unavailable cases. Validate grants, revision, compatibility and dependencies atomically before writes. Record actor, resource, action, safe revision change and request ID on server. Agree model, casing, lifecycle, field units and precision, category compatibility, guide reuse policy, dependency and archive semantics, and concurrency rules with Backend.

## Mock operation

The three versioned stores use tab-scoped sessionStorage. Refresh and navigation keep the mock records; closing the tab or clearing these keys resets them. Category links are resolved against the same category adapter used in 03-A. React Query caches are scoped to active identity and cleared according to session isolation. Successful size mutations invalidate the size guide and reference queries. Mock persistence and authorization have no production effect.
