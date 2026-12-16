# Backend acceptance criteria

Use the fixed clock and isolated fixture overrides in [test scenarios](reference/test-scenarios/README.md). These are proposed behavioral tests. Status codes and operation examples are in the [OpenAPI draft](api/openapi.yaml). Error-path requests use the same schema where invalidity depends on state. Run OpenAPI response validation in addition to the state and authorization assertions.

## AT-01

- **Requirements** — KA-CAT, KA-CTG.
- **Operations** — `listProducts`, `listCategories`.
- **Given** Variant fixtures, page=99, stocked black variant and sold-out charcoal variant.
- **When** Filter category=hoodies, color=charcoal, inStock=true, page=99; separately request categories.
- **Then** 200, no matching row, page 1 of 1, global facets; published categories.
- **Persisted effects** — Read only.
- **Expected error** — —.
- **Security assertion** — Bound query and sorting work.

## AT-02

- **Requirements** — KA-PRD, KA-COL, KA-MED.
- **Operations** — `readProduct`, `listProductCards`, `listRelatedProducts`, `listCollections`, `readCollection`, `readMedia`.
- **Given** forest with black XL stock 0 and black L override; nature fixture.
- **When** Read forest, nature and related; request duplicate/missing IDs; unknown slug.
- **Then** 200 stable facts and no duplicated refs; 404 unknown.
- **Persisted effects** — Read only.
- **Expected error** — NOT_FOUND.
- **Security assertion** — No draft data or unsafe media URLs.

## AT-03

- **Requirements** — KA-SRC.
- **Operations** — `searchProducts`.
- **Given** Synthetic catalog.
- **When** Search Arabic kaf in کوهستان with irregular spaces.
- **Then** 200 mountain and alpine in stable search-preview order.
- **Persisted effects** — Read only.
- **Expected error** — —.
- **Security assertion** — Length and preview limits.

## AT-04

- **Requirements** — KA-INV, KA-CRT.
- **Operations** — `readAvailability`, `addCartItem`.
- **Given** forest-black-XL stock 0, owned empty cart.
- **When** Read then add 1.
- **Then** 200 stock 0, add 409.
- **Persisted effects** — No line written.
- **Expected error** — OUT_OF_STOCK.
- **Security assertion** — Derive stock from server.

## AT-05

- **Requirements** — KA-INV, KA-PAY.
- **Operations** — `startPayment`.
- **Given** Two owned current quotes for last unit, stock 1, different carts.
- **When** Initiate concurrently.
- **Then** One 201, one 409.
- **Persisted effects** — One hold, remaining zero; no negative inventory even after retries.
- **Expected error** — OUT_OF_STOCK.
- **Security assertion** — Atomic conditional reservation.

## AT-06

- **Requirements** — KA-CRT.
- **Operations** — `readCart`, `addCartItem`, `replaceCartVariant`.
- **Given** Cart has 1 forest olive M and 2 forest black M; target stock enough.
- **When** Add duplicate and then switch into existing target.
- **Then** 200 exact single target line, correct sum.
- **Persisted effects** — One revision per successful mutation, no duplicate key.
- **Expected error** — —.
- **Security assertion** — Owner and revision mandatory.

## AT-07

- **Requirements** — KA-CRT, KA-INV.
- **Operations** — `updateCartItem`, `removeCartItem`.
- **Given** Existing quantity 1; stock 2.
- **When** Set 3; then delete at current revision.
- **Then** 409 then 200.
- **Persisted effects** — Failed edit writes nothing; delete removes once.
- **Expected error** — OUT_OF_STOCK.
- **Security assertion** — Reject malformed quantities before mutation.

## AT-08

- **Requirements** — KA-PRI, KA-PAY.
- **Operations** — `validateCart`, `startPayment`.
- **Given** Quote priced at 890000; current price 900000 before attempt.
- **When** Validate cart, then initiate old quote.
- **Then** 200 refreshed pricing; 409 for attempt.
- **Persisted effects** — No provider charge or hold; request re-review.
- **Expected error** — PRICE_CHANGED.
- **Security assertion** — Observed client value is advisory.

## AT-09

- **Requirements** — KA-PRO.
- **Operations** — `setCartCoupon`, `removeCartCoupon`.
- **Given** Eligible merchandise 2390000 at fixed clock; valid, inactive, expired, min-insufficient fixture alternatives.
- **When** Apply KAIA200; remove; submit each invalid alternative.
- **Then** 200 discount 200000; removal restores subtotal; 422 for each invalid.
- **Persisted effects** — At most one stored code; failed apply preserves previous state.
- **Expected error** — COUPON_INVALID / COUPON_EXPIRED / COUPON_MINIMUM.
- **Security assertion** — Evaluate server date and SKU eligibility.

## AT-10

- **Requirements** — KA-PRO, KA-PRI.
- **Operations** — `setCartCoupon`, `validateCart`.
- **Given** Eligible subtotal 2100001, gross 2400001.
- **When** Set KAIA10 and validate repeatedly.
- **Then** 200 coupon 210000 and net 1890001; product discount 300000 shown once.
- **Persisted effects** — No second coupon or duplicate reduction.
- **Expected error** — —.
- **Security assertion** — Integer floor once on aggregate.

## AT-11

- **Requirements** — KA-SHP, KA-PRI.
- **Operations** — `listDestinations`, `listShippingOptions`, `createQuote`.
- **Given** Tehran city, Rey, net 2000000; then one toman below.
- **When** Fetch choices and quote at boundary.
- **Then** 200/201 standard free at boundary; below standard 59000; express charged; Rey excludes special.
- **Persisted effects** — Quote total = net + one shipping charge.
- **Expected error** — SHIPPING_UNAVAILABLE if forced.
- **Security assertion** — Destination and fee server-derived.

## AT-12

- **Requirements** — KA-CHK, KA-ORD.
- **Operations** — `createQuote`, `startPayment`, `readPayment`, `readGuestReceipt`.
- **Given** Guest mount, valid recipient and stock, provider sandbox succeeds.
- **When** Quote, pay, verify, fetch receipt.
- **Then** 201/200 and owned guest receipt, no account required.
- **Persisted effects** — Guest order created once, cart settles, no attached customer.
- **Expected error** — —.
- **Security assertion** — Receipt grant scoped to order and excluded from URL.

## AT-13

- **Requirements** — KA-CHK, KA-ORD, KA-AUT.
- **Operations** — `createQuote`, `startPayment`, `listOrders`.
- **Given** Signed-in customer with own address and valid cart.
- **When** Prefill, quote, pay, read history.
- **Then** 201 then 200 with order under same account.
- **Persisted effects** — One order; earlier guest order still guest.
- **Expected error** — —.
- **Security assertion** — Principal bound before attempt.

## AT-14

- **Requirements** — KA-CHK.
- **Operations** — `createQuote`, `readQuote`, `startPayment`.
- **Given** Expired quote and malformed postcode variant of fixture.
- **When** Read/initiate expired quote; submit malformed recipient/address.
- **Then** 409 and 422 with safe field messages.
- **Persisted effects** — No reservation, provider call or order.
- **Expected error** — QUOTE_EXPIRED / VALIDATION_FAILED.
- **Security assertion** — No PII in errors or URLs.

## AT-15

- **Requirements** — KA-PAY.
- **Operations** — `startPayment`, `verifyPayment`, `readPayment`.
- **Given** Provider success for one matching 949000 toman attempt.
- **When** Initiate and verify server-side.
- **Then** 201 then 200 paid with order ID.
- **Persisted effects** — Save immutable order, consume hold, settle cart, emit outbox once.
- **Expected error** — —.
- **Security assertion** — Verify merchant, reference and exact units.

## AT-16

- **Requirements** — KA-PAY.
- **Operations** — `readPayment`, `startPayment`.
- **Given** First attempt confirmed failed.
- **When** Read state then retry quote if still current.
- **Then** 200 failed then new 201 ID.
- **Persisted effects** — Release terminal failed hold once; no order for failed attempt.
- **Expected error** — —.
- **Security assertion** — Each provider reference is distinct.

## AT-17

- **Requirements** — KA-PAY.
- **Operations** — `readPayment`, `verifyPayment`.
- **Given** Provider confirms cancellation.
- **When** Verify and read result after user returns.
- **Then** 200 cancelled.
- **Persisted effects** — Release hold once; cart intact.
- **Expected error** — —.
- **Security assertion** — Browser outcome alone has no authority.

## AT-18

- **Requirements** — KA-PAY.
- **Operations** — `receivePaymentCallback`, `readPayment`.
- **Given** Same signed provider event and a distinct event for the same provider transaction.
- **When** Send replay and out-of-order delivery.
- **Then** 204 for accepted/replayed events; stable paid result.
- **Persisted effects** — One settlement and outbox event.
- **Expected error** — PAYMENT_EVENT_INVALID for invalid authentication.
- **Security assertion** — Verify provider policy and prevent regressions.

## AT-19

- **Requirements** — KA-ORD, KA-PAY, KA-CRT.
- **Operations** — `startPayment`, `verifyPayment`, `readPayment`.
- **Given** Existing pending/successful attempt and concurrent cart changes.
- **When** Replay same key, then changed payload; replay finalization.
- **Then** Original 201 for same fingerprint; 409 on different body.
- **Persisted effects** — One order and one cart settlement; preserve unrelated rows.
- **Expected error** — IDEMPOTENCY_CONFLICT.
- **Security assertion** — Scope keys by principal and operation.

## AT-20

- **Requirements** — KA-PAY, KA-ORD.
- **Operations** — `receivePaymentCallback`, `verifyPayment`, `readPayment`.
- **Given** Provider verifies paid, transaction fails before order write.
- **When** Reconcile durably from provider verification record.
- **Then** 200 reconciling then paid; provider failure presents 503 if needed.
- **Persisted effects** — Retry finalization without charging twice; preserve paid evidence.
- **Expected error** — UPSTREAM_UNAVAILABLE if provider unreachable.
- **Security assertion** — Alert and quarantine late/amount-mismatch cases.

## AT-21

- **Requirements** — KA-ORD.
- **Operations** — `readOrder`, `readOrderTracking`.
- **Given** Delivered fixture; change catalog price, name, SKU and image.
- **When** Read original receipt/tracking.
- **Then** 200 old facts, ordered events and current tracking state.
- **Persisted effects** — Historical snapshot immutable.
- **Expected error** — —.
- **Security assertion** — Access private to owner.

## AT-22

- **Requirements** — KA-AUT.
- **Operations** — `requestOtp`, `resendOtp`, `verifyOtp`, `registerUser`.
- **Given** Injected test sender and clock; prior challenge expires at T+180s in fixture profile.
- **When** Verify at boundary, resend after cooldown, register with one proof then replay.
- **Then** 409 expiry, 202 resend, 201 first registration, 409 replay.
- **Persisted effects** — Only fresh proof establishes one customer.
- **Expected error** — OTP_EXPIRED / REGISTRATION_PROOF_INVALID.
- **Security assertion** — Never send real SMS from tests or log OTP.

## AT-23

- **Requirements** — KA-AUT.
- **Operations** — `requestOtp`, `verifyOtp`.
- **Given** Test attempts cap five and fake provider.
- **When** Submit malformed code then five wrong format-valid codes.
- **Then** 422 format/wrong until cap; 429 lock and retry hint.
- **Persisted effects** — Malformed input doesn't consume; wrong codes atomically consume; no session.
- **Expected error** — OTP_INVALID / OTP_ATTEMPTS_EXHAUSTED.
- **Security assertion** — Throttle per agreed abuse dimensions.

## AT-24

- **Requirements** — KA-AUT.
- **Operations** — `readSession`, `logout`.
- **Given** Session expires at current timestamp; second active fixture.
- **When** Get expired session, logout second, retry protected read.
- **Then** 401, 204, 401.
- **Persisted effects** — Revocation persists across clients; clear active cookie.
- **Expected error** — SESSION_EXPIRED / AUTH_REQUIRED.
- **Security assertion** — No trust in UI guard.

## AT-25

- **Requirements** — KA-ORD.
- **Operations** — `readOrder`, `readGuestReceipt`.
- **Given** Customer B with A's order ID or guest with a different grant.
- **When** Fetch foreign order and random nonexistent ID.
- **Then** Indistinguishable 404.
- **Persisted effects** — Read only.
- **Expected error** — NOT_FOUND.
- **Security assertion** — No enumeration or cross-principal cache.

## AT-26

- **Requirements** — KA-ADR.
- **Operations** — `listAddresses`, `createAddress`, `updateAddress`, `setDefaultAddress`, `deleteAddress`.
- **Given** Two owners; A has default and second address.
- **When** B patches A then A deletes default, promotes new default.
- **Then** 404 foreign; 204 delete; list contains one replacement default.
- **Persisted effects** — Atomic owner-only write, exactly one default if nonempty.
- **Expected error** — NOT_FOUND.
- **Security assertion** — No cross-owner address contents.

## AT-27

- **Requirements** — KA-REV.
- **Operations** — `listReviewEligibility`, `listReviews`, `createReview`, `updateReview`.
- **Given** A owns delivered orbit; B has no delivery.
- **When** B submits then A creates twice and edits.
- **Then** 403, 201, 409, 200.
- **Persisted effects** — Unique review, preserve original createdAt.
- **Expected error** — REVIEW_INELIGIBLE / REVIEW_EXISTS.
- **Security assertion** — Delivered ownership checked against snapshots.

## AT-28

- **Requirements** — KA-NOT.
- **Operations** — `listNotifications`, `markNotificationRead`, `markNotificationsRead`, `readNotificationPreferences`, `updateNotificationPreferences`.
- **Given** Replay same order/support event for A twice.
- **When** List, mark read twice, change category and reload.
- **Then** 200 one event and stable first read time.
- **Persisted effects** — Unique recipient/source event, canonical preferences persisted.
- **Expected error** — —.
- **Security assertion** — No conversation text or cross-owner rows.

## AT-29

- **Requirements** — KA-SUP.
- **Operations** — `readTicket`, `addTicketMessage`, `closeTicket`.
- **Given** Ticket owned by A; B signed in.
- **When** B reads/replies; A closes, retries closure, tries reply.
- **Then** 404 foreign; 200 closure replay; 409 closed reply.
- **Persisted effects** — One close system message and no foreign mutation.
- **Expected error** — NOT_FOUND / TICKET_NOT_WRITABLE.
- **Security assertion** — Check session and ownership on every mutation.

## AT-30

- **Requirements** — KA-WIS.
- **Operations** — `listWishlist`, `saveWish`, `removeWish`, `mergeWishlist`.
- **Given** Same item in local and signed-in list, one unpublished ID.
- **When** Explicit merge and idempotent put/delete.
- **Then** 200/204 one canonical visible membership; misses skipped.
- **Persisted effects** — No duplicates or cross-user writes.
- **Expected error** — —.
- **Security assertion** — Owner from session, decision D08.

## AT-31

- **Requirements** — KA-ORD.
- **Operations** — `reorderItems`.
- **Given** Owned delivered fixture includes orbit available, silence unavailable.
- **When** Request reorder at current revision.
- **Then** 200 skip silence, add orbit at 860000.
- **Persisted effects** — Current cart updates once, original order untouched.
- **Expected error** — —.
- **Security assertion** — Verify order and cart owner.

## AT-32

- **Requirements** — KA-PRF.
- **Operations** — `readProfile`, `updateProfile`.
- **Given** Signed-in A.
- **When** Submit valid Persian alias then symbols/digits.
- **Then** 200 normalized profile; 422 invalid alias.
- **Persisted effects** — Only approved display-name field saved.
- **Expected error** — VALIDATION_FAILED.
- **Security assertion** — Return masked mobile only.

## AT-33

- **Requirements** — KA-BRD, KA-MED.
- **Operations** — `readBrand`, `readHomepage`, `readMedia`.
- **Given** Published draft fixture projection and unpublished asset.
- **When** Read public resources plus missing asset.
- **Then** 200 approved media and content; 404 unpublished.
- **Persisted effects** — Read only.
- **Expected error** — NOT_FOUND.
- **Security assertion** — Trusted media and no private fields.

## AT-34

- **Requirements** — KA-JRN.
- **Operations** — `listArticles`, `readArticle`.
- **Given** Published, draft, archived entries; broken related reference.
- **When** List/filter; read a published and a draft slug.
- **Then** 200 published only, related IDs resolved; 404 draft.
- **Persisted effects** — Read only.
- **Expected error** — NOT_FOUND.
- **Security assertion** — Only published public responses cacheable.

## AT-35

- **Requirements** — KA-FAQ, KA-POL.
- **Operations** — `listFaqs`, `readPolicy`.
- **Given** Approved shipping FAQ with Persian digits and stable section.
- **When** Search free-shipping threshold and load current policy.
- **Then** 200 normalized match and stable published version.
- **Persisted effects** — Read only.
- **Expected error** — NOT_FOUND for missing edition.
- **Security assertion** — Render plain content and safe links.

## AT-36

- **Requirements** — KA-CON, KA-NWS.
- **Operations** — `submitContact`, `readContactChannels`, `subscribeNewsletter`.
- **Given** Synthetic contact address and explicit newsletter consent; duplicate email.
- **When** Submit valid, invalid and duplicate.
- **Then** 202 indistinguishable success for duplicates; 422 invalid.
- **Persisted effects** — Queue once according to retention, or no write for invalid input.
- **Expected error** — VALIDATION_FAILED.
- **Security assertion** — Abuse throttles; never disclose existence of a matching order or subscription.

## AT-37

- **Requirements** — KA-SUP.
- **Operations** — `listTickets`, `createTicket`, `addTicketMessage`.
- **Given** A owns one order, B owns another.
- **When** Create returns ticket linked to B then A; replay key and reply.
- **Then** 422 foreign linked order, 201 owned creation/replay, 200 reply awaitingSupport.
- **Persisted effects** — One initial message, durable conversation; no automatic refund.
- **Expected error** — VALIDATION_FAILED.
- **Security assertion** — Links checked server-side with generic field message.

## AT-38

- **Requirements** — KA-LOC.
- **Operations** — `listProductCards`.
- **Given** Corrupt recent storage, more than eight IDs, indexing disabled.
- **When** Open product and render persisted recents; request unknown detail URL.
- **Then** Local data safe; cards 200 omit unknown; detail HTTP 404.
- **Persisted effects** — Only 8 sanitized local IDs; no profile sync.
- **Expected error** — NOT_FOUND.
- **Security assertion** — Only public IDs leave browser through card projection.

## AT-39

- **Requirements** — KA-CHK, KA-CRT.
- **Operations** — `createQuote`, `addCartItem`.
- **Given** Inject DB failure during atomic write.
- **When** Submit with valid current revisions.
- **Then** 500 safe request ID (or 503 for dependency outage).
- **Persisted effects** — Rollback complete; retry key resolves safely.
- **Expected error** — INTERNAL_ERROR / UPSTREAM_UNAVAILABLE.
- **Security assertion** — No DB details, PII or secrets in response.

## AT-40

- **Requirements** — KA-AUT, KA-PAY.
- **Operations** — `requestOtp`, `verifyPayment`.
- **Given** Provider unavailable during send and payment verification.
- **When** Call each endpoint using synthetic provider adapter.
- **Then** 503 with bounded retry guidance; pending attempt remains visible.
- **Persisted effects** — No fabricated verification; durable retry or reconciliation.
- **Expected error** — UPSTREAM_UNAVAILABLE.
- **Security assertion** — No provider secrets or raw payloads.

## AT-41

- **Requirements** — KA-CRT, KA-AUT.
- **Operations** — `mergeCart`.
- **Given** Customer cart contains one unit; guest cart one same line plus a retired variant.
- **When** Sign in with both credentials and explicitly merge; retry same key.
- **Then** 200 merged quantity two and one unmerged line with issue; replay equivalent result.
- **Persisted effects** — Owned cart revised once; retired row remains in scoped guest cart.
- **Expected error** — IDEMPOTENCY_CONFLICT on changed fingerprint.
- **Security assertion** — Require both credential scopes, CSRF and cart revision.
