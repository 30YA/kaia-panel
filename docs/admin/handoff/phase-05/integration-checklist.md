# Integration checklist

1. Approve the storefront/Admin crosswalk for snapshots, statuses, timeline and stable IDs with Backend, fulfillment and finance.
2. Approve D02/D15 session grant mappings and deny-by-default resource and field policies. Define auditing and retention with privacy.
3. Approve semantics and version the API schema, shared errors, date ranges, money types, idempotency receipts and conflict envelopes. Add compatibility fixtures.
4. Implement the independent Backend with authoritative audits, durable concurrency and transactional stock behavior after D06 and D10. Test duplicate/concurrent delivery, cancellation, shipment and inventory movements.
5. Register approved Admin operations under `src/core/services`, connect the scoped adapter through `useAPI`, and acquire effective grants from the staff session. Keep the synthetic adapter for test and development.
6. Verify read/write/redaction, required device and browser flows, printing, session restoration and failure recovery in staging. Collect explicit rollout approval.
