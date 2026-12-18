# Payment contract

Only upstream authoritative verification creates captures. A browser redirect, pending attempt or existing order paid status supplies no replacement for capture evidence. Preserve verified amount and confirmation time where available. Imported legacy rows with missing capture evidence retain an unknown confirmed amount and a reconciliation issue. No Admin command writes or confirms payment evidence.

Backend validates provider callbacks and signatures, event freshness, attempt and provider identity, exact amounts and monetary units. Deduplicate deliveries, establish provider-reference uniqueness and link captures to order, attempt and settlement independently. Record disputed or unmatched money as evidence for authorized review. Keep raw callbacks, full card numbers, credentials and tokens outside Admin projections.
