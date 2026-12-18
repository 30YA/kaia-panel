# Draft stock movement contract

Append-only Movement contains opaque ID, inventoryId, variantId, type, physical and reserved deltas, before and after physical/reserved quantities, reason, note, referenceType/reference, actorId, UTC occurredAt, correlationId and resulting version. Opening, receiving, increasing/decreasing adjustments and count reconciliation are local movement types. No direct update/delete endpoint. Threshold changes do not append movements. Correct errors through an authorized compensating command.

Reason registry covers opening, receiving, physical_count, damaged, lost, correction and other; other requires an explanatory note. A nonzero signed difference must match before/after. Unsuccessful commands write no ledger rows. Synthetic opening movements record physical balance; demonstration reserves are preloaded and immutable in this phase. Production reconciliation should account for all hold changes and retention.
