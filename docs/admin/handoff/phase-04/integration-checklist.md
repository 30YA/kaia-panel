# Integration checklist

1. Approve D02/D06/D10/D15/D16 and the [decision worksheet](open-decisions.md).
2. Agree location scope, stable Variant migration, opening data, consistent availability snapshots, constraints and durable ledger/audit.
3. Implement approved API endpoints and integrate via existing useAPI, DTO mapping and permission/session isolation. Never reuse Customer endpoints for Admin stock writes.
4. Test races, rollback, idempotency, revocation, terminal transitions and conservation under commerce workflows. Confirm server authorization and production gating before release.
