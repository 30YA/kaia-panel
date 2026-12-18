# Acceptance criteria

- Verify authoritative verification, multiple attempts, unknown legacy payments, late callback, unmatched captures and duplicate event delivery.
- Exercise full, partial and concurrent refunds, maker-checker approval, authorization, failed versus unknown outcomes, retry, durable receipts and crash recovery.
- Verify cumulative reservation conservation, immutable original capture/order evidence and unchanged inventory or fulfillment.
- Reconcile duplicates, amount mismatch and missing evidence replays. Review, acknowledge, dismiss and reopen on material evidence changes. Settlement disagreements remain visible.
- Verify all payment data fields, order customer projection, private notes, audit, session cache invalidation and spreadsheet-safe scoped export. Test pagination and date/currency boundaries.
- Run desktop, tablet and mobile workflows with RTL, keyboard and both themes. Verify the production client serves neither local authentication nor financial fixture data.
