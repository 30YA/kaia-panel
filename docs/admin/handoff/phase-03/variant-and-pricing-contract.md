# Draft variants, SKU and pricing contract

Use immutable variant IDs scoped to product, opaque category/color/size IDs, and a global case-insensitive reserved SKU. ASCII SKU accepts letters, digits and approved separator characters. Archived combinations and SKUs remain occupied. Generate at most 100 selected missing combinations per request; the entire batch succeeds or none persists. More than one variant per color/size pair is rejected. Mock locks the variant topology and historical SKU of published products; allow live changes only under an approved revision policy.

| Operation ID | Method and path | Permission | Request → response | Acceptance |
| --- | --- | --- | --- | --- |
| listAdminProductVariants | GET /products/{id} variant projection | products.read | ID → variant array | No writable inventory quantity. |
| generateAdminVariants | POST /products/{id}/variants | products.update | Revision, array of colorId/sizeId/sku → ProductDto | Atomic validation against current references, existing SKU/pairs and guide coverage. Audit IDs. |
| updateAdminSku | PATCH /products/{id}/variants/{variantId}/sku | products.update | Revision and SKU → ProductDto | Reject historical SKU change and collisions. Audit before/after. |
| archiveAdminVariant | POST /products/{id}/variants/{variantId}/archive | products.archive | Revision → ProductDto | Draft product only in mock. Preserve IDs and SKU. |
| updateAdminBasePrice | PUT /products/{id}/price | products.price.update | Revision, nullable Price → ProductDto | Independent grant, reject unpriced active live variant. |
| updateAdminVariantPrice | PUT /products/{id}/variants/{variantId}/price | products.price.update | Revision, nullable Price → ProductDto | Null inherits base price; nonnull replaces entire price object. |

Wire currency is TOMAN. Local amount is a positive JavaScript safe integer; compare-at is null or a greater positive safe integer. Present Persian glyphs at the UI boundary. Effective prices determine a range across valid active variants; missing prices display as unavailable. Mutations use revision preconditions and atomic unique constraints. Audit actor, SKU/resource ID and authorized value change. Reserve 422 for invalid input, 409 for uniqueness/dependency/transitions and approved 409/412 for revision conflicts. Inventory, taxes, payment and promotions are separate concerns.
