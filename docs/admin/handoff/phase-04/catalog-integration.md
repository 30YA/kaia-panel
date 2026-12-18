# Catalog integration

Join inventory by immutable Variant ID. Use the existing catalog snapshot for metadata and taxonomy/attributes for labels. SKU is searchable display information, never the stock key. Product list and editor use permission-gated inventory projections and invalidate with inventory writes; catalog lifecycle/classification writes also invalidate relevant inventory reads. Known totals across active variants are shown only with complete coverage. Published, active and available together establish mock sellability.

Preserve archived history and quantities. A confirmed hold or inconsistent inventory snapshot blocks risky catalog archive. No inventory write is available from Product Editor. Legacy Storefront stock is imported as the opening mock fixture only; the catalog DTO does not contain a second writable quantity.
