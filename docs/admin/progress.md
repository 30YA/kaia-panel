# Admin progress

| Phase | Status |
| --- | --- |
| 01 Business Foundation | Implemented. KAIA shell, Persian dashboard, mock read boundary and Admin contract governance are in place. |
| 02-A Authentication Foundation | Implemented for local development and test. Production access remains closed pending Backend approval. |
| 02-B Roles, Permissions & Access Control | Implemented for local development and test. Production policy remains pending D02/D15 approval. |
| 02-C Security QA & Backend Handoff | Mock frontend QA complete. Backend integration and production authentication remain pending D02/D15. |
| 03-A Category & Collection Management | Implemented and verified with local mock services on /categories and /collections. |
| 03-B Product Attributes & Size Guides | Implemented and verified with local mock services and the size guide editor. |
| 03 Product, variants, pricing, media and publication | Local mock catalog complete and verified. Backend integration and production access remain pending. |
| 04 Inventory & Stock Management | Local mock operational and verified. Backend and production integration pending. |
| 05 Orders & Fulfillment | Local mock operational and verified. Backend integration and production readiness pending. |
| 06 Payments, Refunds, Reconciliation & Settlements | Local mock operational and verified. Backend/provider approvals and production readiness pending. |
| 07–11 Domain operations | Planned. |
| 12 Analytics & Reporting | Planned. Dashboard currently shows unavailable metrics. |
| 13 Settings, Staff & Audit Logs | Planned. |
| 14 Engineering Audit & Backend Integration Readiness | Planned. |

Phase 01 removes subscription, dollar revenue and template account activity from the main experience. Reference routes are local development only. Dashboard data is deliberately empty, and the existing dashboard chart accepts a typed sales series. The storefront handoff stays unchanged. See the [route map](route-map.md), [open decisions](open-decisions.md) and [contract registry](api/contract-registry.md).

## Phase 01 verification

- Passed TypeScript standalone and during the production Webpack build with `pnpm build --webpack`. The default Turbopack attempt stalled and was stopped.
- Passed production Chrome smoke checks for root redirect, 404 responses for reference and planned routes, Persian RTL, dashboard empty states, active navigation, keyboard search with focus return, light/dark persistence, desktop sidebar collapse and mobile drawer at 360 px without horizontal overflow. The checked flow produced no browser console errors.
- Biome passed on the new application modules and directly rewritten files checked in scope. Repository-wide `pnpm lint` remains failing with 219 errors and 59 warnings, versus 224 errors and 59 warnings on the baseline. The project has no ESLint or application unit-test command.
- The storefront handoff Python validator could not run in the available Python environment because PyYAML was missing. Phase 01 made no changes to the handoff contract.

## Phase 02-A verification

- Passed all seven authentication logic tests with `pnpm test:auth`, standalone TypeScript, targeted Biome and `pnpm build --webpack`.
- Passed Chrome checks for the initial guard, failed and disabled logins, manager and staff identity, redirect allowlist, reload restoration, logout, expiry, dark theme retention and 360 px layout. The production dashboard returned a server redirect to the unavailable login page even with a seeded mock record, and the browser reported no console errors in the tested flow.
- Production authentication and Phase 02-B permission enforcement await D02/D15 approval. See the [authentication foundation](authentication-foundation.md).

## Phase 02-B verification

- Passed 18 logic tests through `pnpm test:auth` (7 authentication regressions and 11 authorization tests), standalone TypeScript, targeted Biome and `pnpm build --webpack`.
- Passed Chrome checks for allowed manager/staff access, direct access and reload denial for the unassigned fixture, navigation and search filtering, mobile sidebar at 360 px, theme retention, logout and expiry. The production dashboard redirected to unavailable login with a seeded mock record. No browser console errors were observed in the tested flow.
- D02 and D15 remain open. See the [authorization foundation](authorization.md) for role policy, customer/admin separation, and draft backend enforcement.

## Phase 02-C verification

- Passed all 18 existing auth/access tests and four new regressions for unsupported or malformed session records, permission-aware return destinations, cache cleanup across identity changes and the exported registry.
- Standalone TypeScript and the Webpack production build passed. Targeted Biome completed with no errors and nine existing explicit-any warnings in useAPI.
- Chrome verified manager/staff access and identity switching, denial for the unassigned account after login and on direct access/reload, sidebar and search filtering, the mobile layout at 360 px, expiry, logout and theme retention. Production rejected a seeded mock session and blocked the development pages and demo endpoint. No browser console errors were observed in the tested flow.
- The production JS scan found no demo password, mock session key or no-access fixture markers. The focused workspace secret-pattern scan found no matching private keys or common live credential formats. Backend validation and deployment controls remain pending.
- The [Phase 02 handoff](handoff/phase-02/README.md) contains draft contracts, request/response semantics, permission inventory, mock role matrix, unresolved D02/D15 questions and acceptance tests.

## Phase 03-A verification

- Passed all 22 existing authentication and authorization tests and 11 new catalog tests. Standalone TypeScript, targeted Biome and the Webpack production build passed.
- Chrome verified manager direct login and return, category creation and editing, unsaved-form protection, archive confirmation and linked-product restriction, Persian search, URL status filtering and refresh, collection draft creation and publication, navigation search, mobile sidebar and form at 360 px, dark mode and denied direct access for inventory staff. The checked flow produced no browser console errors.
- Both production category and collection routes returned server redirects to the unavailable login. Seeded browser mock state could not grant access. See the [catalog management notes](category-collection-management.md) and [draft Admin contract](api/catalog-taxonomy.md).

## Phase 03-B verification

- Passed 33 existing auth/catalog tests and 12 new attribute and guide tests. Standalone TypeScript, targeted Biome and the Webpack production build passed.
- Chrome verified color creation/edit, HEX validation, picker and preview, size creation/edit and ordering, guide columns and rows, confirmed row removal, positive measurement validation, preview and save/reopen, dependency denial, restricted direct access and page search, and both themes at a 360 px mobile viewport. No console errors were observed in the tested flow.
- Production redirected all five attribute and guide routes to unavailable staff login, including a direct editor URL and a browser with mock session data. See the [draft product attributes and size guides contract](api/product-attributes.md). No dependency or Storefront contract changed.

## Phase 03 completion verification

- Passed all 45 baseline tests and eight product/media/catalog integration tests. Standalone TypeScript, targeted Biome and the Webpack production build passed.
- Chrome verified owner login, indexed SKU search, category/collection filters, draft creation, separate general and content saves, size-guide assignment, variant generation and SKU conflict, pricing, local image registration, primary/gallery order, taxonomy image assignment, saved preview, incomplete and successful publication, archive, reload persistence, inventory staff denial on direct URLs, light/dark mode, 360 px layout, keyboard focus and logout. No console errors were observed in the checked flow.
- Production redirected new product and media routes to the unavailable staff login, rejected seeded mock identity and blocked development pages/API. No lockfile or Storefront handoff changes.
- See the [complete Phase 03 handoff](handoff/phase-03/README.md). Local media metadata persists in the tab; file previews last only for the current document. Storefront source binaries and production release decisions, including approved SEO and object storage, remain pending. Inventory implementation is outside this phase.

## Phase 04 verification

- Passed all 53 baseline tests plus 12 inventory tests. Standalone TypeScript, targeted Biome and the Webpack production build passed.
- Chrome verified authorized access, filters and SKU search, receiving, positive and negative adjustment, rejected reduction below reservation, threshold change, movement and reservation views, invalid and successful count application, product projection, same-tab reload, denied direct routes and page search for an insufficient role, keyboard, 360 px and theme toggle/logout. No browser console errors were observed.
- Production redirected every new inventory route to inactive staff login even with seeded browser mock state, and development routes remained unavailable. Inventory opening and reservation fixture markers and mock credentials were absent from the production client scripts.
- [Backend handoff](handoff/phase-04/README.md) records quantity/snapshot invariants, actor-scoped replay, physical counting, draft permissions and pending scope decisions. No D02/D06/D10/D15/D16 approval is implied.

## Phase 05 verification

- The local orders, preparation queue, shipments and print routes use separate payment, order and fulfillment states. The mock preserves financial and delivery snapshots and groups order, shipment, notes, events and idempotency receipts into one session storage write.
- Five reference orders preserve missing recipient details, verified payment amounts and reservation links as unknown. Two independent synthetic orders cover dispatch and eligible pre-dispatch cancellation. Phase 05 reads Phase 04 commitments without changing stock, reservations or movements.
- All 65 previous tests and 11 order tests passed. TypeScript, targeted Biome and the Webpack production build passed.
- Chrome verified scoped search and filters, preparation, printing, delivery, cancellation, private-field and print access, refresh, themes, 360 px layouts, keyboard and logout. The tested flows produced no browser console errors.
- The production Chrome check copied an active development session and still redirected all order routes to the disabled login page. Reference UI routes redirected to login and the sample API returned 404. The production client chunks contained no scanned order fixture or demo credential markers.
- [Draft Backend handoff](handoff/phase-05/README.md) records stock settlement, staff scope, provider evidence, cancellation eligibility, refund, privacy and outstanding approval dependencies.

## Responsive table verification

- The shared table constrains wide content to one horizontal scrolling viewport. Headers, cells and grid padding adapt to the available table width. Overflow controls support touch, keyboard and RTL.
- Chrome verified 18 admin views at 320, 360, 768 and 1440 px without page-level horizontal overflow. It also exercised row actions at the far edge, editable stock counts and size guides, virtualized rows and A4 printing.
- All 76 tests, TypeScript, targeted Biome and the Webpack production build passed.

## Phase 06 verification

- The development Finance module preserves original order and capture evidence, separates refund request/review/approval/execution and derives financial follow-up from the Finance store. Refunds leave order totals, fulfillment and inventory unchanged.
- All 76 previous tests and 12 new Finance tests passed. TypeScript, targeted Biome and the Webpack production build passed. The repository-wide Biome run still flags existing formatting and lint diagnostics outside the Phase 06 scope, including the storefront handoff and global stylesheet.
- Chrome verified KPI navigation, filtered payment lookup, linked orders, partial/full refunds, independent approval, over-limit rejection, duplicate submission, same-tab reload, paid cancellation, reconciliation acknowledgement, settlement details, restricted sessions, CSV, keyboard interactions and responsive layouts.
- Production redirected all nine protected Finance URLs to the disabled login page with a copied active development session. The scanned client chunks contained no Finance fixture markers or mock credential marker.
- [Finance draft API](api/finance.md) and [Backend handoff](handoff/phase-06/README.md) record provider verification, durable capacity, privacy, settlement and approval gates.
