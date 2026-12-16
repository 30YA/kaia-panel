# Product requirements

P0 covers the purchase and account foundation, P1 supports storefront operation, and P2 can follow core commerce. Existing behaviors are grounded in the source references. Backend acceptance and API links are proposed.


## KA-CAT · Product catalog and facets

- **Actors and preconditions** — Storefront visitor. Prerequisites include Product, category, collection, variants.
- **Route and behavior** — `/products and /`. Show the shopper a numbered catalog from the URL; filter, sort then slice.
- **Alternatives and failures** — Clamp overshot pages; empty result is page 1 of 1; counts and bounds cover the whole dataset.
- **Input validation** — Repeated enum arrays; OR within groups, AND across; inclusive base prices.
- **Current status and evidence** — Storefront behavior available in the demo. `features/products/catalog/service.ts::getProductCatalog,queryProducts`; `features/products/catalog/query.ts::parseCatalogQuery`. Model `CatalogQuery, Product, CatalogResult`. Tests catalog.test.ts.
- **Expected backend result** — Show the shopper a numbered catalog from the URL; filter, sort then slice. Server adapter and durable authority are draft integration requirements. Priority **P0**.
- **Acceptance** — AT-01. Operations `listProducts`.


## KA-PRD · Product detail and discovery

- **Actors and preconditions** — Storefront visitor. Prerequisites include Catalog and media.
- **Route and behavior** — `/products/[slug], / and quick view`. Resolve current product facts, exact variant and local gallery; load related and recent cards.
- **Alternatives and failures** — Unknown slug 404; absent combination and zero stock differ; missing color image presents fallback notice.
- **Input validation** — Stable slug and IDs; resolve bulk IDs in requested order, dedupe and omit missing.
- **Current status and evidence** — Storefront behavior available in the demo. `features/products/service.ts::getProducts,getProductBySlug,getProductsByIds,getRelatedProducts`; `features/products/selection.ts::sizeForColor,colorImages`. Model `Product, ProductVariant, ProductCardData`. Tests product-detail.test.ts; phase-10-http.mjs.
- **Expected backend result** — Resolve current product facts, exact variant and local gallery; load related and recent cards. Server adapter and durable authority are draft integration requirements. Priority **P0**.
- **Acceptance** — AT-02. Operations `readProduct`, `listProductCards`, `listRelatedProducts`.


## KA-CTG · Categories

- **Actors and preconditions** — Storefront visitor. Prerequisites include Catalog.
- **Route and behavior** — `/products?category=… and /`. List display categories and filter navigation.
- **Alternatives and failures** — Alias tshirts resolves to tees in storefront; unknown query option drops.
- **Input validation** — Stable IDs tees and hoodies; Persian labels.
- **Current status and evidence** — Storefront behavior available in the demo. `features/products/service.ts::getCategories`; `features/products/options.ts::categories`. Model `Category`. Tests catalog.test.ts.
- **Expected backend result** — List display categories and filter navigation. Server adapter and durable authority are draft integration requirements. Priority **P0**.
- **Acceptance** — AT-01. Operations `listCategories`.


## KA-COL · Collections

- **Actors and preconditions** — Storefront visitor. Prerequisites include Catalog and media.
- **Route and behavior** — `/collections, /collections/[slug], /products?collection=…`. Show visual narrative and member products.
- **Alternatives and failures** — Unknown slug 404; featured uses first fallback; suggestions omit current.
- **Input validation** — space URL alias maps to cosmos; lookbook may reference products.
- **Current status and evidence** — Storefront behavior available in the demo. `features/collections/service.ts::getCollections,getCollectionBySlug,getFeaturedCollection,getRelatedCollections,getCollectionsByIds`; `features/products/catalog/service.ts::getCollectionProducts`. Model `EditorialCollection, Product`. Tests editorial.test.ts; phase-10-http.mjs.
- **Expected backend result** — Show visual narrative and member products. Server adapter and durable authority are draft integration requirements. Priority **P1**.
- **Acceptance** — AT-02. Operations `listCollections`, `readCollection`.


## KA-INV · Variants and inventory

- **Actors and preconditions** — Storefront visitor. Prerequisites include Products and checkout.
- **Route and behavior** — `/products/[slug], /cart, /checkout`. Check exact color/size, stock and limits; expose current availability.
- **Alternatives and failures** — Zero sells nothing; concurrent last-unit purchase requires server arbitration.
- **Input validation** — Positive safe quantity; unique SKU and product/color/size identity.
- **Current status and evidence** — Storefront behavior available in the demo. `features/products/types.ts::ProductVariant`; `features/cart/model.ts::updateProductQuantity`; `features/products/selection.ts::remainingStock`. Model `ProductVariant, CartItem`. Tests product-detail.test.ts; checkout.test.ts.
- **Expected backend result** — Check exact color/size, stock and limits; expose current availability. Global reservation and stock decrement are future behavior. Priority **P0**.
- **Acceptance** — AT-04, AT-05, AT-07. Operations `readAvailability`.


## KA-SRC · Persian product search

- **Actors and preconditions** — Storefront visitor. Prerequisites include Catalog.
- **Route and behavior** — `Header search and /products?q=…`. Token match across product name, category label and slug; bounded preview.
- **Alternatives and failures** — Empty search accepted; no hits return empty list.
- **Input validation** — NFKC and Persian letter folding; cleaned max 100; all tokens match.
- **Current status and evidence** — Storefront behavior available in the demo. `features/search/search.ts::searchProducts`; `features/search/text.ts::cleanSearchTerm,normalizePersian`. Model `Product, CatalogQuery`. Tests catalog.test.ts; storefront.test.ts.
- **Expected backend result** — Token match across product name, category label and slug; bounded preview. Server adapter and durable authority are draft integration requirements. Priority **P0**.
- **Acceptance** — AT-03. Operations `searchProducts`.


## KA-CRT · Shopping cart

- **Actors and preconditions** — Guest or active customer. Prerequisites include Inventory, pricing and guest identity.
- **Route and behavior** — `/cart, header and purchase controls`. Read cart; add, set, remove or switch exact variant; settle purchased quantities.
- **Alternatives and failures** — Merge duplicates atomically; preserve stale invalid lines for repair; rehydrate legacy rows.
- **Input validation** — Authoritative stock, positive integer, product/variant pair and optimistic revision.
- **Current status and evidence** — Storefront behavior available in the demo. `features/cart/service.ts::getCartCatalog`; `features/cart/store.ts::useCart`; `features/cart/model.ts::replaceVariant,sanitizeCart,settleOrderCart`. Model `CartItem, CartProduct, CartLine`. Tests cart.test.ts; checkout.test.ts; phase-07.mjs.
- **Expected backend result** — Read cart; add, set, remove or switch exact variant; settle purchased quantities. Server adapter and durable authority are draft integration requirements. Priority **P0**.
- **Acceptance** — AT-04, AT-06, AT-07, AT-19, AT-39, AT-41. Operations `readCart`, `addCartItem`, `updateCartItem`, `removeCartItem`, `replaceCartVariant`, `mergeCart`.


## KA-WIS · Wishlist

- **Actors and preconditions** — Guest or active customer. Prerequisites include Identity and catalog.
- **Route and behavior** — `Header, product cards, /account/wishlist`. Guest toggles local IDs; signed-in adapter may sync after agreed merge.
- **Alternatives and failures** — Deduplicate; stale product does not render; logout rebinds view.
- **Input validation** — Unique product per account; client must only submit IDs.
- **Current status and evidence** — Storefront behavior available in the demo. `features/wishlist/store.ts::useWishlist`. Model `Product IDs`. Tests phase-09.mjs.
- **Expected backend result** — Guest toggles local IDs; signed-in adapter may sync after agreed merge. Account synchronization and guest union are future behavior. Priority **P1**.
- **Acceptance** — AT-30. Operations `listWishlist`, `saveWish`, `removeWish`, `mergeWishlist`.


## KA-PRI · Authoritative pricing

- **Actors and preconditions** — Storefront visitor. Prerequisites include Catalog and cart.
- **Route and behavior** — `/products, /cart, /checkout`. Calculate variant-aware price and separately display compare-at discount.
- **Alternatives and failures** — Price changed warning; stale price blocks repeat payment quote when fingerprint differs.
- **Input validation** — Safe integer toman; current amount times quantity; exclude invalid lines.
- **Current status and evidence** — Storefront behavior available in the demo. `features/products/pricing.ts::variantPrice,isOnSale,discountPercent`; `features/cart/pricing.ts::resolveCart,summarizeCart`. Model `ProductPriceData, CartSummary`. Tests cart.test.ts; product-detail.test.ts; checkout.test.ts.
- **Expected backend result** — Calculate variant-aware price and separately display compare-at discount. Server adapter and durable authority are draft integration requirements. Priority **P0**.
- **Acceptance** — AT-08, AT-10, AT-11. Operations `validateCart`.


## KA-PRO · Promotions

- **Actors and preconditions** — Storefront visitor. Prerequisites include Pricing and cart.
- **Route and behavior** — `/cart and /checkout`. Apply/remove one code and recalculate on merchandise changes.
- **Alternatives and failures** — Expired/inactive/minimum errors; invalid coupon blocks checkout review.
- **Input validation** — Trim and uppercase; eligible scope, expiry, cap and rounding.
- **Current status and evidence** — Storefront behavior available in the demo. `features/promotions/coupons.ts::evaluateCoupon,evaluatePromotion,normalizeCoupon`. Model `Coupon, CartSummary`. Tests cart.test.ts; checkout.test.ts.
- **Expected backend result** — Apply/remove one code and recalculate on merchandise changes. Server adapter and durable authority are draft integration requirements. Priority **P0**.
- **Acceptance** — AT-09, AT-10. Operations `setCartCoupon`, `removeCartCoupon`.


## KA-SHP · Destinations and shipping

- **Actors and preconditions** — Storefront visitor. Prerequisites include Pricing and checkout.
- **Route and behavior** — `/checkout and /shipping`. Choose province/city and eligible method; price against discounted subtotal.
- **Alternatives and failures** — Switching destination clears invalid city/method; standard alone may qualify free.
- **Input validation** — Province/city pairing; special only Tehran city in demo.
- **Current status and evidence** — Storefront behavior available in the demo. `features/shipping/service.ts::getDestination,availableShipping,shippingCharge`; `features/checkout/model.ts::updateShippingField`. Model `ShippingMethod, ShippingAddress`. Tests checkout.test.ts; support.test.ts.
- **Expected backend result** — Choose province/city and eligible method; price against discounted subtotal. Server adapter and durable authority are draft integration requirements. Priority **P0**.
- **Acceptance** — AT-11. Operations `listDestinations`, `listShippingOptions`.


## KA-CHK · Guest and authenticated checkout

- **Actors and preconditions** — Guest or active customer. Prerequisites include Cart, shipping, inventory, identity optional.
- **Route and behavior** — `/checkout, /checkout?step=review`. Review server quote from validated cart, recipient, address and method.
- **Alternatives and failures** — Requote expired/stale cart; invalid method or coupon blocks submit; preserve form in flow.
- **Input validation** — Iranian mobile/postcode, normalized fields; server binds owner and snapshot.
- **Current status and evidence** — Storefront behavior available in the demo. `features/checkout/model.ts::validateShipping,checkoutQuote`; `features/checkout/submission.ts::reviewedCheckout,createOrderSnapshot`. Model `ShippingForm, CheckoutProduct, Quote`. Tests checkout.test.ts; phase-10-commerce.mjs.
- **Expected backend result** — Review server quote from validated cart, recipient, address and method. Server adapter and durable authority are draft integration requirements. Priority **P0**.
- **Acceptance** — AT-12, AT-13, AT-14, AT-39. Operations `createQuote`, `readQuote`.


## KA-PAY · Payment and result

- **Actors and preconditions** — Guest or active customer, plus payment provider. Prerequisites include Checkout, inventory, orders and provider.
- **Route and behavior** — `/checkout, /checkout/result`. Start payment from accepted quote; display verified status, retry failed or cancelled.
- **Alternatives and failures** — Duplicate/reordered callback converges; pending may need reconciliation.
- **Input validation** — Server owns amount, verifies provider and validates credential/owner on reads.
- **Current status and evidence** — Storefront behavior available in the demo. `features/payments/service.ts::initiatePayment,completeMockPayment,cancelPayment,getPaymentResult,completedPayment,withCheckoutLock`. Model `PaymentAttempt, PaymentRecord`. Tests checkout.test.ts; phase-10-commerce.mjs.
- **Expected backend result** — Start payment from accepted quote; display verified status, retry failed or cancelled. Provider verification, callbacks and durable reconciliation are future behavior. Priority **P0**.
- **Acceptance** — AT-05, AT-08, AT-15, AT-16, AT-17, AT-18, AT-19, AT-20, AT-40. Operations `startPayment`, `readPayment`, `verifyPayment`, `receivePaymentCallback`.


## KA-ORD · Orders, tracking and buy again

- **Actors and preconditions** — Customer or scoped guest receipt holder. Prerequisites include Identity, checkout, payment and catalog.
- **Route and behavior** — `/account/orders, /account/orders/[orderId], /checkout/result`. Read owned history, immutable receipt and timeline; reorder eligible exact variants.
- **Alternatives and failures** — Generic missing/foreign response; skip unavailable lines; previous guest purchases remain guest.
- **Input validation** — Separate order/payment lifecycle; newest first; order-number display only.
- **Current status and evidence** — Storefront behavior available in the demo. `features/orders/account-service.ts::getOrdersByUserId,getOrderByIdForUser,orderEvents,trackingTimeline,filterOrders`; `features/orders/buy-again.ts::planReorder`. Model `MockOrder, OrderItem, OrderEvent`. Tests account.test.ts; phase-09.mjs.
- **Expected backend result** — Read owned history, immutable receipt and timeline; reorder eligible exact variants. Server adapter and durable authority are draft integration requirements. Priority **P0**.
- **Acceptance** — AT-12, AT-13, AT-19, AT-20, AT-21, AT-25, AT-31. Operations `listOrders`, `readOrder`, `readOrderTracking`, `reorderItems`, `readGuestReceipt`.


## KA-AUT · Passwordless authentication, registration and account shell

- **Actors and preconditions** — Anonymous or active customer. Prerequisites include Delivery provider, user and session store.
- **Route and behavior** — `/auth, /account and protected subroutes`. Normalize mobile, request and verify OTP; known user signs in; first-time user consumes registration proof.
- **Alternatives and failures** — Expired, wrong, locked, resend and logout; safe return path after sign-in.
- **Input validation** — Server expiry, single use, throttling and ownership; never trust browser guard.
- **Current status and evidence** — Storefront behavior available in the demo. `features/auth/service.ts::createMockAuth,browserAuth`; `features/auth/repository.ts::getCurrentSession,logout`; `features/auth/redirect.ts::safeReturnUrl`. Model `AuthUser, AuthSession, OtpChallenge, RegistrationProof`. Tests auth.test.ts; phase-08.mjs; phase-09.mjs.
- **Expected backend result** — Normalize mobile, request and verify OTP; known user signs in; first-time user consumes registration proof. Server adapter and durable authority are draft integration requirements. Priority **P0**.
- **Acceptance** — AT-13, AT-22, AT-23, AT-24, AT-40, AT-41. Operations `requestOtp`, `resendOtp`, `verifyOtp`, `registerUser`, `readSession`, `logout`.


## KA-PRF · Customer profile

- **Actors and preconditions** — Signed-in customer. Prerequisites include Identity.
- **Route and behavior** — `/account and /account/profile`. Show masked identity and edit display name.
- **Alternatives and failures** — Refuse invalid alias; fresh session loads server profile.
- **Input validation** — Trim and collapse spaces; Unicode letter/mark, ZWNJ, space, hyphen; 2–48.
- **Current status and evidence** — Storefront behavior available in the demo. `features/profile/service.ts::normalizeDisplayName`; `features/auth/session-provider.tsx::AuthSessionProvider`. Model `AuthUser, display-name override`. Tests account.test.ts; phase-09.mjs.
- **Expected backend result** — Show masked identity and edit display name. Server adapter and durable authority are draft integration requirements. Priority **P1**.
- **Acceptance** — AT-32. Operations `readProfile`, `updateProfile`.


## KA-ADR · Saved addresses

- **Actors and preconditions** — Signed-in customer. Prerequisites include Identity and shipping.
- **Route and behavior** — `/account/addresses and /checkout`. Create/edit/delete own addresses; default and checkout prefill.
- **Alternatives and failures** — First defaults; deletion promotes replacement; changed destination clears invalid method.
- **Input validation** — Label 1–40; reuses shipment address validation with phone/method excluded.
- **Current status and evidence** — Storefront behavior available in the demo. `features/addresses/service.ts::getAddresses,validateAddress,saveAddress,setDefaultAddress,removeAddress,prefillAddress`. Model `AddressDraft, SavedAddress`. Tests account.test.ts; phase-09.mjs.
- **Expected backend result** — Create/edit/delete own addresses; default and checkout prefill. Server adapter and durable authority are draft integration requirements. Priority **P1**.
- **Acceptance** — AT-26. Operations `listAddresses`, `createAddress`, `updateAddress`, `deleteAddress`, `setDefaultAddress`.


## KA-REV · Reviews

- **Actors and preconditions** — Signed-in customer with delivered purchase. Prerequisites include Orders, identity and catalog.
- **Route and behavior** — `/account/reviews; ratings shown on catalog`. List eligible purchases and create or edit one review per user/product.
- **Alternatives and failures** — Duplicate create conflicts; empty eligible list when no delivered purchase.
- **Input validation** — Owner delivered item, integer stars 1–5, text 5–500 trimmed.
- **Current status and evidence** — Storefront behavior available in the demo. `features/reviews/service.ts::getReviewableProducts,saveReview`. Model `Review, OrderItem`. Tests account.test.ts; phase-09.mjs.
- **Expected backend result** — List eligible purchases and create or edit one review per user/product. Server adapter and durable authority are draft integration requirements. Priority **P1**.
- **Acceptance** — AT-27. Operations `listReviews`, `createReview`, `listReviewEligibility`, `updateReview`.


## KA-NOT · Notifications and settings

- **Actors and preconditions** — Signed-in customer. Prerequisites include Orders, support, identity and editorial.
- **Route and behavior** — `/account, /account/notifications, /account/settings`. Read inbox and unread count; mark selected/all; edit categories.
- **Alternatives and failures** — Deduplicate by stable event identity; preserve first read time.
- **Input validation** — Owned rows only; support notifications omit conversation content.
- **Current status and evidence** — Storefront behavior available in the demo. `features/notifications/service.ts::getNotifications,markNotificationsRead,readNotificationState,getUnreadCount`. Model `Notification, Preferences, ReadReceipt`. Tests account.test.ts; support.test.ts; phase-09.mjs.
- **Expected backend result** — Read inbox and unread count; mark selected/all; edit categories. Server adapter and durable authority are draft integration requirements. Priority **P1**.
- **Acceptance** — AT-28. Operations `listNotifications`, `markNotificationRead`, `markNotificationsRead`, `readNotificationPreferences`, `updateNotificationPreferences`.


## KA-BRD · Brand and homepage content

- **Actors and preconditions** — Storefront visitor. Prerequisites include Media and owner approval.
- **Route and behavior** — `/about and /`. Load brand story and homepage assets; keep layout local.
- **Alternatives and failures** — Empty optional sections handled without exposing drafts.
- **Input validation** — Media attribution, approved publication and safe links.
- **Current status and evidence** — Storefront behavior available in the demo. `features/brand/service.ts::getBrandContent`; `features/home/content.ts::benefits,categoryTiles,brandValues`. Model `Brand fixture, homepage composition`. Tests editorial.test.ts; phase-10-audit.mjs.
- **Expected backend result** — Load brand story and homepage assets; keep layout local. Remote homepage composition data is optional; the current page assembles content locally. Priority **P2**.
- **Acceptance** — AT-33. Operations `readBrand`, `readHomepage`.


## KA-JRN · Journal

- **Actors and preconditions** — Storefront visitor. Prerequisites include Media, catalog and collections.
- **Route and behavior** — `/journal and /journal/[slug]`. Search published articles; render details, related and commerce references.
- **Alternatives and failures** — Draft/archive/unknown 404; omit stale references.
- **Input validation** — Category allowlist; stable order by date and slug; sanitize media and links.
- **Current status and evidence** — Storefront behavior available in the demo. `features/journal/service.ts::getArticles,getArticleBySlug,getFeaturedArticle,getArticleCategories,getRelatedArticles,publishedArticles`; `features/journal/references.ts::getArticleReferences`. Model `Article, ArticleSection`. Tests editorial.test.ts; phase-10-http.mjs.
- **Expected backend result** — Search published articles; render details, related and commerce references. Server adapter and durable authority are draft integration requirements. Priority **P2**.
- **Acceptance** — AT-34. Operations `listArticles`, `readArticle`.


## KA-FAQ · FAQ and help search

- **Actors and preconditions** — Storefront visitor. Prerequisites include Shipping, policies and sizing.
- **Route and behavior** — `/faq and /support`. Filter published entries by category and all normalized search tokens.
- **Alternatives and failures** — Invalid category ignored by storefront; empty and anchor states.
- **Input validation** — FAQ folds Persian and Arabic digits; approved internal links.
- **Current status and evidence** — Storefront behavior available in the demo. `features/help-center/service.ts::searchFaq,findFaq,publishedFaq,parseFaqQuery`. Model `Faq, FaqQuery, HelpLink`. Tests support.test.ts; phase-10-commerce.mjs.
- **Expected backend result** — Filter published entries by category and all normalized search tokens. Server adapter and durable authority are draft integration requirements. Priority **P1**.
- **Acceptance** — AT-35. Operations `listFaqs`.


## KA-POL · Store policies and size help

- **Actors and preconditions** — Storefront visitor. Prerequisites include Owner approval and shipping configuration.
- **Route and behavior** — `/privacy, /returns, /shipping, /terms, /size-guide`. Display approved policy and sample sizing/care content; navigation uses fragments.
- **Alternatives and failures** — Returns terms pending owner decision; unknown policy API key 404.
- **Input validation** — Public content must be explicitly published; preserve stable anchors.
- **Current status and evidence** — Storefront behavior available in the demo. `features/policies/content.ts`; `features/products/detail/content.ts::sizeGuides,sampleCare`. Model `Policy sections, SizeGuide`. Tests support.test.ts; phase-10-audit.mjs.
- **Expected backend result** — Display approved policy and sample sizing/care content; navigation uses fragments. Backend publication of approved legal editions is future behavior. Priority **P1**.
- **Acceptance** — AT-35. Operations `readPolicy`.


## KA-CON · Public contact

- **Actors and preconditions** — Visitor or guest buyer. Prerequisites include Support operations and privacy.
- **Route and behavior** — `/contact`. Validate and accept public enquiry, including guest-order question.
- **Alternatives and failures** — Demo discards input; production queue needs approved routing; never reveal matching order.
- **Input validation** — Name 2–60, channel <=120, topic allowlist, optional receipt syntax, message 1–2000.
- **Current status and evidence** — Storefront behavior available in the demo. `features/contact/service.ts::validateContact,submitMockContact`; `config/contact.ts::contactConfig`. Model `ContactInput, ContactErrors`. Tests support.test.ts; phase-10-commerce.mjs.
- **Expected backend result** — Validate and accept public enquiry, including guest-order question. Durable routing and channel discovery are future behavior. Priority **P1**.
- **Acceptance** — AT-36. Operations `submitContact`, `readContactChannels`.


## KA-SUP · Support tickets and returns enquiries

- **Actors and preconditions** — Signed-in customer; future support agent. Prerequisites include Identity, orders and notifications.
- **Route and behavior** — `/account/support, /account/support/new, /account/support/[ticketId]`. Owner creates, reads, replies and closes; returns currently opens investigation ticket.
- **Alternatives and failures** — Closed/resolved deny replies; duplicate submissions converge; foreign IDs generic missing.
- **Input validation** — Order/returns require owned order; subject 3–100, body 1–2000; active session.
- **Current status and evidence** — Storefront behavior available in the demo. `features/support/service.ts::getTicketsByUserId,getTicketByIdForUser,validateTicket,createTicket,addTicketMessage,closeTicket`; `features/support/use-ticket-actions.ts::useTicketActions`. Model `Ticket, TicketMessage, TicketInput`. Tests support.test.ts; phase-10-commerce.mjs.
- **Expected backend result** — Owner creates, reads, replies and closes; returns currently opens investigation ticket. Server adapter and durable authority are draft integration requirements. Priority **P1**.
- **Acceptance** — AT-29, AT-37. Operations `listTickets`, `createTicket`, `readTicket`, `addTicketMessage`, `closeTicket`.


## KA-NWS · Newsletter

- **Actors and preconditions** — Public visitor. Prerequisites include Provider and retention decision.
- **Route and behavior** — `/`. Validate email and show a success state; production consent and delivery need sign-off.
- **Alternatives and failures** — Duplicate acceptance should avoid enrollment disclosure.
- **Input validation** — Current browser email validity only; proposed explicit consent.
- **Current status and evidence** — Storefront behavior available in the demo. `features/home/newsletter.tsx::Newsletter`. Model `Local status; proposed subscription`. Tests No dedicated contract assertion identified.
- **Expected backend result** — Validate email and show a success state; production consent and delivery need sign-off. Production enrollment and consent are future behavior. Priority **P2**.
- **Acceptance** — AT-36. Operations `subscribeNewsletter`.


## KA-MED · Public media

- **Actors and preconditions** — Storefront visitor. Prerequisites include Catalog, editorial and storage.
- **Route and behavior** — `Catalog, editorial and campaign routes`. Serve approved image renditions via URLs in DTOs.
- **Alternatives and failures** — Missing color-specific asset handled by current gallery; old snapshots retain image references.
- **Input validation** — Persian alt, dimensions in proposed metadata, trusted HTTPS or same-origin path.
- **Current status and evidence** — Storefront behavior available in the demo. `features/products/types.ts::ProductImage`; `features/collections/types.ts::EditorialCollection`; `features/journal/types.ts::Article`. Model `ProductImage, gallery and proposed asset metadata`. Tests storefront.test.ts; editorial.test.ts.
- **Expected backend result** — Serve approved image renditions via URLs in DTOs. Media metadata lookup and upload/management are future behavior. Priority **P1**.
- **Acceptance** — AT-02, AT-33. Operations `readMedia`.


## KA-LOC · Local presentation and browser-only state

- **Actors and preconditions** — Storefront visitor. Prerequisites include Public read APIs for cards and metadata only.
- **Route and behavior** — `All routes; /account/settings`. Keep theme, local recent IDs, dialog UX, journal anchors and Persian presentation local; hydrate cards on demand.
- **Alternatives and failures** — Corrupt storage sanitized; non-public SEO defaults; true detail 404 before streaming.
- **Input validation** — Recent history capped at eight; sitemap only published routes when opted in.
- **Current status and evidence** — Local behavior. `features/recently-viewed/model.ts::recentProductIds,recordProductView`; `features/recently-viewed/actions.ts::getRecentlyViewedProducts`; `features/theme/theme-toggle.tsx`; `app/robots.ts`; `app/sitemap.ts`; `proxy.ts::proxy`. Model `Theme, recent IDs, query view, panel/form state`. Tests product-detail.test.ts; storefront.test.ts; phase-10-http.mjs.
- **Expected backend result** — Keep state in the browser; card data remains a public lookup. Priority **Local**.
- **Acceptance** — AT-38. Public projection uses KA-PRD.
