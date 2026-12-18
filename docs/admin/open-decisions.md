# Admin decisions requiring approval

| Decision | Handoff | Owners | Gate |
| --- | --- | --- | --- |
| Staff audience, session transport, revocation, CSRF and step-up policy | D02, D03, D15 | Backend, platform, owner, security | Phase 02 |
| Staff roles, per-resource grants, segregation of duties and break-glass policy | D15 | Owner and security | Phase 02 |
| Mount, error and conflict wire contract, list bounds and adoption process | API conventions draft | Backend and Admin | First HTTP integration |
| Product IDs, SKU migration and publication workflow | D16, D11 | Catalog, storefront, backend and brand | Phase 03 |
| Stock holds and late-payment recovery | D06 | Fulfillment, finance and backend | Phases 04–06 |
| Order transitions, returns and refund policy, provider and exact denomination | D04, D09, D10 | Owner, finance, operations and backend | Phases 05–09 |
| Shipping tariffs and promotion policy | D05, D07 | Finance, fulfillment and merchandising | Phase 07 |
| Customer projection, support SLA and data/export/audit retention | D10, D14, D15 | Privacy, support, security and owner | Before processing private data |
| Publication approval, review moderation, channels and consent | D11–D14 | Brand, legal, moderation and support | Phases 10–11 |
| Reporting time zone, gross/net definitions, settlement scope and stock thresholds | D06, D09 | Finance, operations and backend | Phase 12 |

Phase 02-A keeps D02 and D15 open. Before implementing the production adapter, agree staff login method and anti-enumeration policy, cookie or token transport, origin/CSRF handling, session expiry and renewal, revocation and repeated logout behavior, and the minimum staff identity and grant projection. See the [draft operations](authentication-foundation.md#proposed-admin-authentication-api).

Phase 02-B implements the mock matrix and typed access policy. D15 approval still covers single or multiple role assignments, custom roles, direct grants, effective permission projection, per-resource enforcement and the authorization error contract. D02 and D15 jointly govern revocation and how grant changes propagate to active sessions. [Draft authorization contract](authorization.md)

Phase 02-C provides the [D02/D15 decision worksheet](handoff/phase-02/open-decisions.md) for Backend, owner, security and platform review. All questions remain pending.

Phase 03-A keeps D11 and D16 open. Confirm hierarchy, stable relation IDs, slug uniqueness/aliases and redirects, linked-product archive/reassignment, collection editorial and media publication rules, and revision/atomic conflict handling. The current mock blocks archive when membership is positive or unknown and fixes slugs on live records. [Catalog draft](api/catalog-taxonomy.md)

Phase 03-B leaves color/size IDs, public enum migration, slug/code uniqueness, lifecycle, garment measurement units and precision, category compatibility, shared-guide revisioning, dependency scope, archive, and concurrency open for D16 and Backend review. D15 approval is pending for the four attributes grants provided to the mock Administrator and Catalog Manager. [Attribute contract](api/product-attributes.md)

See the [Phase 03 decision worksheet](handoff/phase-03/open-decisions.md) for pending catalog identity, pricing, publication, media, conflict and inventory scope decisions.

Phase 04 retains D02, D06, D10, D15 and D16 as open decisions. See the [inventory worksheet](handoff/phase-04/open-decisions.md).

Phase 05 keeps staff scope, shipment and delivery authority, stock settlement, payment evidence, cancellation, privacy and catalog reference decisions open. See the [Phase 05 decision worksheet](handoff/phase-05/open-decisions.md) for D02, D05, D06, D09, D10, D14, D15 and D16.

Phase 06 retains D02, D04, D06, D09, D10, D14 and D15 for financial integration. Confirm provider evidence and deduplication, integer currency limits, durable refund capacity, maker/checker and execution authority, settlement matching and private export policy. [Finance decision worksheet](handoff/phase-06/open-decisions.md)
