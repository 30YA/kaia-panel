# Inventory integration

Read the [Phase 04 inventory model](../phase-04/inventory-domain-model.md) by exact order reference and variant ID. A live held quantity is evidence only when held totals reconcile with the stock record and the sum of the order's required units for that variant. Missing references are unknown. Partial, extraneous or incompatible commitments are blocked. Availability alone supplies no evidence of an order commitment.

Local preparation reads one inventory snapshot per command. Refresh and command-time checks catch inventory changes. Synthetic demo dispatch and cancellation use the explicit pre-settled marker. No Phase 05 command writes balances, reservations, movements or counts.

Backend must decide the single owner and time of reservation consumption, physical deduction, release and late-payment recovery. Side effects required by dispatch or cancellation must commit together with order, shipment, revision, receipt and audit or use an approved recoverable cross-service design. Prevent duplicate movements and include authoritative reference IDs. [D06 and Phase 04 boundary](../phase-04/order-payment-integration-boundary.md)
