# Proposed implementation roadmap

Foundation precedes identity and catalog in parallel. Cart depends on catalog and actor resolution; shipping/quotes depend on cart pricing; payment and orders depend on quotes, identity and inventory. Account history and support depend on orders. Public editorial work may proceed independently after content publication and identity/reference contracts stabilize.

| Phase | Scope, dependencies and entities | Operations and business rules | Security/test gate and definition of done |
| --- | --- | --- | --- |
| 01 Architecture | D01/D02, independent repo, architecture, DTO/error/health boundary | Adopt approved contract governance, no commerce routes yet | Local/CI environment, secret injection, structured logging, reviewed ADRs |
| 02 Storage and test harness | Migrations, fixture seeds, clock, transaction and provider doubles | Establish inventory/order and idempotency primitives | Repeatable migrations, backups, rollback/recovery and race tests |
| 03 Identity | Customer, OTP, proof, sessions; D02/D03 | KA-AUT, BR-AUT | AT-22–24 pass, usable owner principal and revocation tests |
| 04 Catalog and stock | Product/variant/category/collection/media references; D06/D16 | KA-CAT/PRD/CTG/INV/SRC, say availability; BR-CAT/INV/SRC | Filter/order fixtures and conditional stock invariants pass |
| 05 Cart, wishlist and coupon | Identity and catalog; cart revision, promotion and product membership | KA-CRT/WIS/PRI/PRO, BR-CRT/PRI/PRO | Guest binding, concurrent edits, merge and rounding pass; D07/D08 approved |
| 06 Shipping and checkout | Cart and pricing; destination, shipping version and quote | KA-SHP/CHK; BR-SHP/CHK | Signed-in and guest quote flows pass D05/D06 and expiry tests |
| 07 Payment and orders | Quote and reservation; attempt, payment, hold, order, outbox | KA-PAY/ORD; BR-PAY/ORD | Provider sandbox and failure injection prove durable idempotency and recovery |
| 08 Profile and addresses | Identity; profile and address ownership | KA-PRF/ADR; BR-PRF/ADR | Owner isolation, masked identity and concurrent default tests pass |
| 09 Reviews and notifications | Orders and identity; reviews, preferences, events and receipts | KA-REV/NOT; BR-REV/NOT | Unique eligibility/read-dedup, preference behavior and moderation decision |
| 10 Editorial and media | Content registry, approved assets, catalog references | KA-COL/BRD/JRN/MED, publication gates | Public drafts inaccessible, editorial refs safe and caches revalidated |
| 11 Help and support | Orders and identity; versioned help, contact intake, tickets, consent | KA-FAQ/POL/CON/SUP/NWS; BR-SUP/CON/NWS | Verify access, timeout, privacy and approval gates D10/D11/D14 |
| 12 Admin essentials | Separate client capabilities and operator roles | Publish/adjust catalog and stock, fulfill, reconcile, support, audit | D15 approvals and protected roles; complete operational procedure |
| 13 Reliability and security | All services and external vendors | Contract validation, load budget, fault injections and privacy operations | No production sign-off until replay, isolation, recovery, telemetry and backup constraints verified |
| 14 Integration readiness | Storefront adapters, environment, feature toggles and rollback | Deploy approved sandbox contract, no cutover until consumer suites pass | Run guest and signed-in Chrome/mobile flows; documented support/rollback/forward-recovery owner |

Phases 8, 10 and parts of 11 can overlap after prerequisites. The implementation team should allocate provider sandbox time early and freeze phase-specific contracts when owners agree.
