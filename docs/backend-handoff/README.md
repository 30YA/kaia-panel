# KAIA backend engineering handoff

Source baseline is storefront commit `0fc3c49c5ce4aed481c020bd0cb40066e6e6cdf6`, extracted on 2026-12-11 from a clean working tree. This package is designed for an independent backend developer. Storefront and admin are separate clients.

## Start here

1. Read [product requirements](product-requirements.md), [business rules](business-rules.md) and [Phase 10 reconciliation](source-audit.md) for what the storefront does today.
2. Review [open decisions](open-decisions.md) with storefront, backend and business owners. Prioritize session/deployment architecture, guest merge and ownership, tariff/discount approval, stock holds, payment provider, currency and finance/retention policies.
3. Review the [OpenAPI draft](api/openapi.yaml), [conventions](api/conventions.md), [error codes](api/error-codes.md) and [examples](api/api-examples.json). Freeze the approved contract before integration. Provider callbacks and tenant-specific settings remain subject to sign-off.
4. Use [models](domain-models.md), [storage requirements](database-requirements.md), [workflows](workflows.md), [security](authentication-security.md) and [admin capabilities](admin-requirements.md) to plan implementation. The [implementation roadmap](implementation-roadmap.md) connects phases to test gates.
5. Connect feature adapters via the [service map](frontend-service-map.md) and [integration guide](integration-guide.md). Match changes to the [traceability matrix](traceability-matrix.md) and [acceptance criteria](acceptance-criteria.md). Synthetic source fixtures, frontend declarations and offline contract validation are under [reference](reference/test-scenarios/README.md).
6. Copy [backend AGENTS.md](AGENTS.md) to the backend project when creating that repository. Use its rules alongside the agreed contract and ADRs.

The [manifest](manifest.json) inventories deliverables and records validation. [System context](diagrams/system-context.md) and [logical ERD](diagrams/logical-erd.md) are starting points for architecture review. Fixture media paths refer to the storefront; the ZIP contains text and synthetic reference data only.

## Verification

The OpenAPI 3.1.1 document passed openapi-spec-validator, and the bundled validator checked every local reference and both example sets against their schemas. Backend execution, final provider payloads and commercial-policy acceptance remain integration work. The storefront baseline passed lint, type checking, 71 Node tests, the 24-test integration subset, five Chromium browser suites and the Phase 10 HTTP sweep. The standard Turbopack build command hit a local helper-port denial in this environment. Direct Next CLI and the Webpack fallback each completed; the direct run emitted a Turbopack worker warning. Browser verification used the direct production build.
