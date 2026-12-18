# Acceptance criteria

- Authorized staff can list, search and filter order and shipment projections. Unauthorized direct routes, field lookup and print requests fail closed. No shopper identity can grant staff access.
- Historical names, SKU, pricing and delivery data survive catalog updates and order transitions. Missing upstream evidence remains nullable.
- Exercise full mock preparation, incomplete picking, issue resolution, packing, shipment registration, tracking correction, and permissioned delivery. A paid cancellation preserves payment data and flags follow-up. Post-dispatch cancellation is rejected.
- Verify identical replay, different-payload conflicts, outdated versions, failed persistence and one event/shipment per operation. Prepare and cancel against current commitment without stock changes. Before Backend rollout repeat with concurrent transactions and injected stock-side failures.
- Verify role changes and logout, restricted data and print fields, RTL A4, theme, mobile, keyboard and same-tab reload. Verify production has no mock access with a replayed dev session.
- Before going live, resolve the [decision gates](open-decisions.md), validate wire contracts and satisfy the [integration checklist](integration-checklist.md).
