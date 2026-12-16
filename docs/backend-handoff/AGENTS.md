# KAIA backend agent instructions

- Develop the backend in its independent repository. The storefront and admin projects are separate clients. Use the approved API baseline and decision records before implementation.
- Make the server authoritative for prices, stock, promotions, shipping, identity, ownership, payment and totals. Validate external input, provider events and persisted boundaries. Apply customer ownership and admin permissions at server ingress.
- Generate and consume OTP securely. Keep demo authentication, simulated payment and browser storage credentials out of production. Keep secrets out of source control, responses, URLs, fixtures and logs.
- Version migrations, test them on representative data and rehearse rollback or forward recovery. Preserve order snapshots independently of catalog and fulfillment edits.
- Use transactional integrity for reservation, settlement, default-address and other critical writes. Enforce payment and order idempotency through durable unique identities. Reconcile ambiguous provider outcomes.
- Maintain automated unit, concurrency, provider-sandbox and OpenAPI contract tests. Keep localized content, DTO mapping and data minimization explicit.
- Coordinate breaking API changes with both clients and maintain changelog/ADRs. Document launch evidence and report pending decisions, validation failures and unresolved defects.
