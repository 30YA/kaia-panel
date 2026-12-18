# Draft concurrency, replay and audit

Require an expected version on stock and count writes. Reject stale records without changing quantity or movement history. Use an approved If-Match/ETag or typed revision over HTTP. Command ID scopes to actor and binds operation, resource and normalized payload. Exact replay returns original result; same ID with different payload conflicts. Count application also enforces terminal immutability independently of replay key.

The mock writes inventory, movement ledger, count and replay data together under a single sessionStorage key. This is a local single-tab write, with no cross-client guarantees. Backend should lock or compare-and-set affected rows in a transaction, enforce referential integrity and safe constraints, use durable replay with agreed retention and avoid partial batches.

Trusted audit actor, action, previous/resulting amounts, reason, reference, inventory/variant IDs, UTC timestamp, request/correlation ID and version come from Backend. Keep security audit separate from stock movements. Redact secrets and personal data. Approve retention and replay conflict behavior before integration.
