# Draft media and association contract

MediaDto includes stable id, metadata name and alt, source/storage reference, MIME, byte size, dimensions, lifecycle, revision, derived usage and timestamps. Unknown metadata stays null. Ordered product associations carry assetId, optional colorId and optional alt override. Primary ID belongs to the gallery. No implicit deletion follows removal of an association.

| Operation ID | Method and path | Permission | Request → response | Acceptance |
| --- | --- | --- | --- | --- |
| listAdminMedia | GET /media | media.read | Search, status and proposed page/pageSize → Media page | Return private scoped metadata and usage. |
| getAdminMedia | GET /media/{id} | media.read | ID → MediaDto | Resolve stable reference, not a temporary URL. |
| registerAdminMedia | POST /media | media.upload | Approved upload manifest → MediaDto | Local mock records validated PNG/JPEG/WebP metadata only; production delivery pending. |
| updateAdminMedia | PATCH /media/{id} | media.update | Revision and name/alt → MediaDto | Preserve identity, binary reference and history; audit. |
| archiveAdminMedia | POST /media/{id}/archive | media.delete | Revision → MediaDto | This existing grant authorizes archive only in Phase 03. Confirm zero authoritative references; retain asset. |
| updateAdminProductGallery | PUT /products/{id}/media | products.update + media.read | Revision, primaryId and ordered gallery → ProductDto | Atomic reorder/relink, validate active asset/color and preserve shared Media. |
| setAdminCategoryMedia | PUT /categories/{id}/media | categories.update + media.read | Nullable assetId and proposed revision → CategoryDto | Active target, valid asset or detachment; update usage and audit. |
| setAdminCollectionMedia | PUT /collections/{id}/media | collections.update + media.read | Nullable assetId and proposed revision → CollectionDto | Nonarchived target, valid asset or detachment; audit. |

Apply common 401/403/404/422 and 409/412 rules. Approve upload idempotency, signed URLs, responsive renditions/versioned CDN, HTTPS, MIME sniffing, byte and dimension quotas, image decoding/transcoding, malware scanning, retention and signed authorization. Derive and check usage inside the write transaction. The mock accepts up to 5 MiB and a decoded pixel limit, preserves metadata across refresh and keeps object URLs only in the current document. Storefront source paths are references; their binaries are absent in this repository. Require a reviewed storage and availability policy before allowing real publication.
