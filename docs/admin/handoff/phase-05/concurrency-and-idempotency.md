# Concurrency and idempotency

The local adapter stores aggregate version, shipment version and a validated idempotency receipt. Sensitive commands consume the order version, which protects shipment changes as part of the aggregate. Receipts are scoped to actor and key. A repeat with identical normalized input and target returns the committed result; reuse with another payload or target conflicts. A fresh key with an outdated expected version is rejected. Recheck permissions before serving even an existing receipt.

In the mock a single session storage write commits updated aggregate, shipment, events and receipt. Failure leaves the previous aggregate and audit intact. UI keeps form input on conflict and offers refresh. Review before resubmitting. The React Query cache and asynchronous interaction guard follow the current staff session.

Backend must make versions, receipt decision, required inventory changes and audit durable as one transaction, or define approved recoverable semantics. Agree token shape, idempotency scope and retention, conflict/redaction response, lock ordering and outbox strategy. Simultaneous tabs or processes require the Backend.
