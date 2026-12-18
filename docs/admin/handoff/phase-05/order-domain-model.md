# Order domain model

An order has a stable ID, display number, creation and update timestamps, optional confirmation and cancellation timestamps, revision, line snapshots, recipient and shipping snapshots, a financial snapshot, payment summary and independent order and fulfillment states. Future Backend must establish the authoritative conversion from checkout to order. Phase 05 reads imported synthetic orders only.

Order line IDs are stable within the order. Product ID and variant ID support lookup. Snapshot fields remain authoritative after catalog edits, archival and removal. Historical rows can contain missing fields. See [snapshot fields](order-snapshot-contract.md).

A fulfillment aggregate includes counts keyed by line ID, packing evidence, operational issues and optional shipment. A cancellation record stores request or execution state, reason, actor, time and a financial follow-up flag. Staff notes and append-only order events have their own identifiers and timestamps. Events include actor category, actor ID when known, previous/resulting state, correlation ID and optional reason and reference. Imported events retain source provenance and can omit actor and correlation fields.

Five orders project the Storefront synthetic reference. Two explicit demo orders, `KA-DEMO-F01` and `KA-DEMO-F02`, exercise the complete UI without consuming stock. The demo orders use synthetic recipients, local mock payment evidence and a pre-settled inventory marker. The marker has no production meaning.
