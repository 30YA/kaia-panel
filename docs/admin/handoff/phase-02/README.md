# KAIA Admin Phase 02 handoff

**Status: Draft.** Frontend implementation uses local synthetic identities. Production access remains closed until an approved staff backend is integrated.

1. Review and answer [D02 and D15](open-decisions.md) with the owner, platform and security.
2. Review [authentication operations](auth-api-contract.md) and [authorization requirements](authorization-contract.md) against the shared [API conventions](../../api/conventions.md).
3. Review the [permission registry](permission-registry.json) and [mock role matrix](role-permission-matrix.md).
4. Implement against the approved contract and run the [integration checklist](integration-checklist.md) and [acceptance criteria](acceptance-criteria.md).

The [Admin architecture](../../architecture.md), [authentication foundation](../../authentication-foundation.md) and [authorization foundation](../../authorization.md) remain the sources of truth. This package contains proposals for the Admin API and introduces no changes to the Storefront OpenAPI.
