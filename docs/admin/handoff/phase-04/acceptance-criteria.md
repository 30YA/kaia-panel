# Draft acceptance criteria

1. Preserve all Storefront Variant IDs. Separate tracked zero, incomplete record and unknown; verify exact availability and overview coverage.
2. Receiving increases physical only, appends one movement, preserves reservations and replays identically. Invalid integer, insufficient stock, wrong permission, stale version and mismatched replay change neither record nor ledger.
3. Threshold updates change classification without adding movements. Stock status is independent of publication.
4. Reservations remain read-only, with active/committed held. Overdue display does not unlock stock. Server tests should exercise race, release, late payment, commit and deduction as approved.
5. Apply complete current counts atomically. Preserve before/after, reject reservation floor violations, stale line versions and duplicate apply. No movement for unchanged stock. Applied/cancelled rows cannot be edited.
6. Verify product projections, retained archive data, catalog archive blocking, tab persistence, session-aware cache, role isolation, mobile navigation, and server production fail-closed behavior.
