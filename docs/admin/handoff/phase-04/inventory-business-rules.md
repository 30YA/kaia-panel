# Draft inventory rules

- Low stock means positive known availability at or below a configured threshold. Null disables low classification, zero effectively flags only the separate out-of-stock status. Unknown is never presented as zero.
- Receiving accepts a positive integer and preserves held units. For an unknown variant it explicitly establishes the opening physical balance. Adjustment is an authorized signed/absolute change; reduction confirmation, reason and reserved floor are mandatory.
- Catalog lifecycle and quantity are independent. Archived rows retain stock, reservations and history, but are not sellable or adjustable in this mock. Active or committed obligations block catalog archive.
- Counts retain the opening per-variant snapshot for conflict detection. Never release commitments to fit a count. No inventory quantity is stored in the product editor.
