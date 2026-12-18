# Draft Backend authorization requirements

The [authorization foundation](../../authorization.md) defines identity, session validity, effective permissions, default deny and grant handling. The [registry](permission-registry.json) is derived from source and the [role matrix](role-permission-matrix.md) is mock-only. Backend role and staff management endpoints belong to later phases.

- Authorize every protected operation on the server. Validate staff audience, live session, enabled account, effective action grant and resource scope. Apply the scope before returning data, counts, exports or mutation results. Keep sensitive customer reads, exports, refunds and grant changes independently authorized.
- Propagate grant changes and account disabling to existing sessions within an approved bound, with immediate revocation for disabled accounts or removed critical grants if approved. Revalidate on sensitive writes. Define renewal, revocation and multi-tab behavior with D02 and D15.
- Run staff authentication separately from customer authentication. Require HTTPS, protected credential storage for the approved method, session fixation protection, expiry and revocation, rate limiting and brute-force controls. Apply CSRF protection for applicable credential transports and restrict credentialed CORS to approved origins. Session transport remains a backend decision.
- Record authoritative audit metadata for authentication outcomes, session revocation, grant changes, sensitive access and business mutations. Agree actor, action, scope, timestamp, outcome, correlation ID and retention. Redact secrets, tokens and sensitive request or response content.

## Future mutation pattern

Choose an explicit registry permission and gate the UI control with PermissionGate. Recheck that grant via usePermissions inside the handler immediately before submitting. Use useAPI and route 401 to session recovery and 403 to a local denial, preserving a valid session. The backend independently authenticates and authorizes the operation and emits the required audit event. Any application callback writing to private state after an await must validate its session scope again. See the [integration checklist](integration-checklist.md).
