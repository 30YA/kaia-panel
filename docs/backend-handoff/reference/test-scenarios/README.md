# Deterministic contract fixture profile

Use [synthetic storefront fixtures](../fixtures/storefront-synthetic.json) and override available stock, provider transitions and clocks per [acceptance case](../../acceptance-criteria.md). Each case starts with clean state. The [wire examples](../../api/api-examples.json) are standalone examples, so apply state assertions from the scenario when chaining requests.

- Clock starts at `2026-12-11T08:00:00Z`. Advance the fixture clock explicitly, including boundary timestamps. Test-order/ticket timestamps from storefront fixtures are historical.
- Customer A is `test-customer-a`, B is `test-customer-b`. Mint credentials inside the test harness and use in-memory delivery. The masked identities and wire placeholder numbers do not identify deliverable users. Never send these sample contacts to a real provider.
- For last-unit races, set the tested variant to stock 1 and synchronize workers at the reservation boundary. Start separate carts and quotes. For invalid-stock tests use `forest-black-XL`. For reorder use the delivered fixture with `orbit` and `silence`.
- Three shipping methods and demo coupon values are source snapshots. Standard quote at 890,000 merchandise costs 59,000 and totals 949,000. Recompute boundary fixtures from the current approved policy when tariffs change.
- Simulate provider orders using a test adapter, two delivery IDs for one provider transaction, mismatched amount, uncertain initiation, failure, cancellation and successful capture. Inject write failure between durable provider verification and final settlement. Verify retries against inventory, cart and order rows as well as HTTP results.
- Run schema validation for request and response examples plus seeded negative, ownership, paging, authorization and concurrency suites. Keep provider-specific contract tests versioned once D04 is resolved.

## Offline contract validation

Run the included Python validator from the package or after extracting the archive. Install validation tools in a disposable environment. The versions used for the handoff run were openapi-spec-validator 0.7.2, PyYAML 6.0.3 and jsonschema 4.25.1.

```sh
python3 -m venv .venv
. .venv/bin/activate
pip install openapi-spec-validator==0.7.2 PyYAML==6.0.3 jsonschema==4.25.1
python reference/test-scenarios/validate-contract.py
```

This checks specification structure, local references and schema conformance of inline and external examples. Live behavior, vendor authentication and authorization require the runtime tests described above.
