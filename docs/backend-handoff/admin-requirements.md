# Proposed admin backend requirements

Admin and storefront use the same domain rules and separate authorization surfaces. The admin repository will define its own UI, client contracts and routes. The storefront OpenAPI draft provides customer and provider operations. These candidate admin powers require D15 owner and security approval.

| Capability | Needed for storefront launch | Permissions, consistency and audit |
| --- | --- | --- |
| Staff authentication, roles and grants | Yes, for live operator access | Separate audience, elevated auth for sensitive actions, grant/revoke audit, prevent customer credentials from crossing the boundary. |
| Product/category/collection CRUD, variant/SKU management, inventory and product media | Yes, through an approved operator or migration workflow | Draft→publish, enforce SKU identity/references, stock adjustments with reason/actor, reserve safely, version images without invalidating receipts. |
| Order management and status changes | Yes | Restrict by fulfillment role, append allowed events, preserve snapshots and paid amount; gate cancel/refund by finance approval and provider verification. |
| Customer management | Minimum support lookup at launch | Scoped lookup and masked projection, verification procedures, audit views/exports and approve durable privacy actions. |
| Coupons and shipping configuration | Yes if enabled | Version rule sets, approve windows/tariffs and impacts on existing quotes. Authorize publication and audit changes. |
| Reviews moderation | Later unless public reviews launch | Queue, decision transitions, reason and history. Aggregate only approved reviews after D13. |
| Journal, brand, homepage, FAQ and policy management | Approved publication needed; admin editing may follow | Editor and approver roles, version/effective dates, reference validation, protected preview and audit. |
| Ticket management, assignments and replies | Yes for production support | Restrict by assignment/team, control transitions, dedupe notifications, gate personal-data access and redact operational exports. |
| Notifications and newsletter management | Later for campaigns/channels | Scope audience, preview, approval and consent enforcement. Order/support outbox monitoring needed when enabled. |
| Sales reporting and reconciliation | Reconciliation minimum at launch; reporting later | Aggregate by currency and settlement state, separate PII, restrict export. Record book corrections append-only. |
| Audit logging | Yes | Immutable or tamper-evident metadata for actor/scope/event/record, retention and review. Avoid secrets and excessive PII. |
