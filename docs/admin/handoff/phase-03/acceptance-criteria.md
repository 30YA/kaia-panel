# Catalog acceptance criteria

- Preserve all 12 reference products, variants, IDs, TOMAN values and classification refs. Search by normalized name, slug, ID and SKU and combine filters with stable pagination.
- Save valid drafts and independent sections. Reject duplicate slugs, invalid classification and unauthorized updates; keep unsaved input on conflict.
- Explicit batch generation creates selected missing combos atomically. Reject duplicate SKU, duplicate pair and archived attributes. Existing IDs and price overrides remain stable.
- Confirm integer, safe TOMAN and valid compare-at. Resolve whole-object price override and enforce separate price permission.
- Validate local image import, attach ordered gallery, designate primary and change taxonomy images using shared IDs. Unlink without deleting the asset. Block archive with any retained dependency.
- Report incomplete publication, permit authorized complete draft, forbid unapproved transitions and keep archived product/variant history. Confirm protected saved preview and no deliberate stock predicate.
- Verify dependency projections, identity-scoped cache and tab persistence, restricted accounts, mobile scroll and production fail-closed. Backend tests additionally verify server authorization, concurrency, secure uploads, revocation and server audit.
