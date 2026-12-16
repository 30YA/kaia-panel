# Frontend service map

One MS record per exported callable or explicitly listed service action at the current boundaries below. Selectors and projections can map to a shared API call or remain local. Signature strings are inferred from the pinned strict TypeScript source. Public fixture reads are synchronous today.

## Product catalog and facets · KA-CAT

- **Data source** — Product fixtures, options and collections.
- **Consumers and routes** — CatalogPage, filter toolbar, collection content, products page. `/products and /`.
- **Error handling and persistence** — Public server fixture; no writes.
- **Proposed operationIds and mapping** — listProducts; getCollectionProducts maps to collection filter.
- **Frontend change and acceptance** — Canonical filter serialization, stable page/total and global facets. See the relevant traceability row and acceptance tests.

- **MS-1** `features/products/catalog/service.ts::queryProducts`

  `(products: readonly Product[], query: CatalogQuery, pageSize?: number): { items: Product[]; total: number; page: number; pageSize: number; totalPages: number; hasNextPage: boolean; hasPreviousPage: boolean; }`

- **MS-2** `features/products/catalog/service.ts::getProductCatalog`

  `(query: CatalogQuery): { availableFilters: { categories: { count: number; id: import("/Users/siavash/Documents/self-learn/kaia/features/products/types").CategoryId; name: string; }[]; collections: { id: CollectionId; name: string; count: number; }[]; colors: { name: string; hex: string; id: import("/Users/siavash/Documents/self-learn/kaia/features/products/types").ColorId; }[]; sizes: import("/Users/siavash/Documents/self-learn/kaia/features/products/types").ProductSize[]; minPrice: number; maxPrice: number; }; items: Product[]; total: number; page: number; pageSize: number; totalPages: number; hasNextPage: boolean; hasPreviousPage: boolean; }`

- **MS-3** `features/products/catalog/service.ts::getCollectionProducts`

  `(collection: CollectionId, limit?: number): { items: Product[]; total: number; page: number; pageSize: number; totalPages: number; hasNextPage: boolean; hasPreviousPage: boolean; }`

- **MS-4** `features/products/catalog/query.ts::parseCatalogQuery`

  `(params: CatalogParams): CatalogQuery`

- **MS-5** `features/products/catalog/query.ts::catalogQueryEntries`

  `(query: Partial<CatalogQuery>): [string, string][]`

- **MS-6** `features/products/catalog/query.ts::catalogHref`

  `(query?: Partial<CatalogQuery>, anchor?: boolean): string`

- **MS-7** `features/products/catalog/query.ts::clearCatalogFilters`

  `(query: CatalogQuery): CatalogQuery`

## Product detail and discovery · KA-PRD

- **Data source** — Product fixtures, sizing and care constants.
- **Consumers and routes** — Product detail routes, home, cart, header quick view, metadata and sitemap. `/products/[slug], / and quick view`.
- **Error handling and persistence** — No match yields undefined or empty results; pricing helpers pure.
- **Proposed operationIds and mapping** — readProduct, listProductCards, listRelatedProducts, listCategories, readAvailability; slug enumeration uses public catalog paging.
- **Frontend change and acceptance** — Map projections and maintain true 404 despite streaming. See the relevant traceability row and acceptance tests.

- **MS-8** `features/products/service.ts::getProducts`

  `(): readonly import("/Users/siavash/Documents/self-learn/kaia/features/products/types").Product[]`

- **MS-9** `features/products/service.ts::getCategories`

  `(): import("/Users/siavash/Documents/self-learn/kaia/features/products/types").Category[]`

- **MS-10** `features/products/service.ts::getProductBySlug`

  `(slug: string): import("/Users/siavash/Documents/self-learn/kaia/features/products/types").Product | undefined`

- **MS-11** `features/products/service.ts::getProductsByIds`

  `(ids: readonly string[]): import("/Users/siavash/Documents/self-learn/kaia/features/products/types").Product[]`

- **MS-12** `features/products/service.ts::getRelatedProducts`

  `(product: (typeof productData)[number], limit?: number): import("/Users/siavash/Documents/self-learn/kaia/features/products/types").Product[]`

- **MS-13** `features/products/pricing.ts::isOnSale`

  `(product: ProductPriceData): boolean`

- **MS-14** `features/products/pricing.ts::variantPrice`

  `(product: ProductPriceData, variant?: ProductVariant): ProductPriceData`

- **MS-15** `features/products/pricing.ts::discountPercent`

  `(price: ProductPriceData): number`

- **MS-16** `features/products/selection.ts::findVariant`

  `(product: Pick<Product, "variants">, color?: ColorId, size?: ProductSize): ProductVariant | undefined`

- **MS-17** `features/products/selection.ts::defaultColor`

  `(product: Pick<Product, "variants" | "colors">): ColorId`

- **MS-18** `features/products/selection.ts::sizeForColor`

  `(product: Pick<Product, "variants">, color: ColorId, size?: ProductSize): ProductSize | undefined`

- **MS-19** `features/products/selection.ts::remainingStock`

  `(variant: ProductVariant | undefined, inCart: number): number`

- **MS-20** `features/products/selection.ts::purchaseQuantity`

  `(requested: number, remaining: number): number`

- **MS-21** `features/products/selection.ts::colorImages`

  `(product: Pick<Product, "image" | "colors" | "gallery">, color?: ColorId): readonly import("/Users/siavash/Documents/self-learn/kaia/features/products/types").ProductImage[]`

## Collections · KA-COL

- **Data source** — collectionData.
- **Consumers and routes** — Collection index/detail, home, article references, catalog. `/collections, /collections/[slug], /products?collection=…`.
- **Error handling and persistence** — Public fixture; missing by slug undefined.
- **Proposed operationIds and mapping** — listCollections, readCollection; metadata uses same read.
- **Frontend change and acceptance** — Stable public slug and optional lookbook reference. See the relevant traceability row and acceptance tests.

- **MS-22** `features/collections/service.ts::getCollections`

  `(): readonly import("/Users/siavash/Documents/self-learn/kaia/features/collections/types").EditorialCollection[]`

- **MS-23** `features/collections/service.ts::getCollectionBySlug`

  `(slug: string): import("/Users/siavash/Documents/self-learn/kaia/features/collections/types").EditorialCollection | undefined`

- **MS-24** `features/collections/service.ts::getFeaturedCollection`

  `(): import("/Users/siavash/Documents/self-learn/kaia/features/collections/types").EditorialCollection`

- **MS-25** `features/collections/service.ts::getRelatedCollections`

  `(slug: string): import("/Users/siavash/Documents/self-learn/kaia/features/collections/types").EditorialCollection[]`

- **MS-26** `features/collections/service.ts::getCollectionsByIds`

  `(ids: readonly string[]): import("/Users/siavash/Documents/self-learn/kaia/features/collections/types").EditorialCollection[]`

## Persian product search · KA-SRC

- **Data source** — Product projections and category names.
- **Consumers and routes** — SearchPanel in header and catalog. `Header search and /products?q=…`.
- **Error handling and persistence** — Search UI transient; fixture panel chunk lazy loaded.
- **Proposed operationIds and mapping** — searchProducts, listProducts.
- **Frontend change and acceptance** — Bound responses and parity with normalization. See the relevant traceability row and acceptance tests.

- **MS-27** `features/search/search.ts::searchProducts`

  `(products: readonly Product[], query: string): Product[]`

- **MS-28** `features/search/text.ts::normalizePersian`

  `(value: string): string`

- **MS-29** `features/search/text.ts::cleanSearchTerm`

  `(value: string): string`

## Shopping cart · KA-CRT

- **Data source** — Catalog projection and persisted kaia-cart v2; v1 decoded.
- **Consumers and routes** — CartPage, CartPanel, header, purchase controls and checkout. `/cart, header and purchase controls`.
- **Error handling and persistence** — Sanitize malformed state, keep stale rows, blocked storage fails checkout, receipt settlement dedupes.
- **Proposed operationIds and mapping** — readCart, validateCart, addCartItem, updateCartItem, replaceCartVariant, removeCartItem, mergeCart; store clearCart has no current consumer.
- **Frontend change and acceptance** — No client pricing authority; preserve durable cart revisions and stale issue display. See the relevant traceability row and acceptance tests.

- **MS-30** `features/cart/service.ts::getCartCatalog`

  `(): { entries: { id: string; slug: string; name: string; categoryId: import("/Users/siavash/Documents/self-learn/kaia/features/products/types").CategoryId; image: import("/Users/siavash/Documents/self-learn/kaia/features/products/types").ProductImage; gallery: Partial<Record<import("/Users/siavash/Documents/self-learn/kaia/features/products/types").ColorId, readonly import("/Users/siavash/Documents/self-learn/kaia/features/products/types").ProductImage[]>> | undefined; colors: readonly import("/Users/siavash/Documents/self-learn/kaia/features/products/types").ColorId[]; sizes: readonly import("/Users/siavash/Documents/self-learn/kaia/features/products/types").ProductSize[]; variants: readonly import("/Users/siavash/Documents/self-learn/kaia/features/products/types").ProductVariant[]; priceToman: number; compareAtPriceToman: number | undefined; isBestSeller: boolean; isNew: boolean; }[]; related: { [k: string]: string[]; }; popular: string[]; }`

- **MS-31** `features/cart/model.ts::isQuantity`

  `(value: unknown): value is number`

- **MS-32** `features/cart/model.ts::isMoney`

  `(value: unknown): value is number`

- **MS-33** `features/cart/model.ts::cartItemKey`

  `({ productId, variantId }: Pick<CartItem, "productId" | "variantId">): string`

- **MS-34** `features/cart/model.ts::totalQuantity`

  `(items: readonly CartItem[]): number`

- **MS-35** `features/cart/model.ts::updateProductQuantity`

  `(items: readonly CartItem[], product: PricingProduct, variantId: string, quantity: number): { items: readonly CartItem[]; added: boolean; }`

- **MS-36** `features/cart/model.ts::setProductQuantity`

  `(items: readonly CartItem[], key: string, product: PricingProduct, quantity: number): readonly CartItem[]`

- **MS-37** `features/cart/model.ts::replaceVariant`

  `(items: readonly CartItem[], key: string, product: PricingProduct, targetId: string): readonly CartItem[]`

- **MS-38** `features/cart/model.ts::sanitizeCart`

  `(value: unknown): { items: CartItem[]; settledOrderIds: string[]; couponCode: string | null; }`

- **MS-39** `features/cart/model.ts::settleOrderCart`

  `(cart: ReturnType<typeof sanitizeCart>, order: { id: string; items: readonly CartItem[]; }): { items: CartItem[]; settledOrderIds: string[]; couponCode: string | null; }`

- **MS-40** `features/cart/pricing.ts::resolveCart`

  `<P extends PricingProduct>(items: readonly CartItem[], products: readonly P[]): { item: CartItem; product: P | undefined; variant: ProductVariant | undefined; unitPrice: number | undefined; previousPrice: number | undefined; priceChanged: boolean; categoryId: import("/Users/siavash/Documents/self-learn/kaia/features/products/types").CategoryId | undefined; issue: string | undefined; lineTotal: number; compareAtTotal: number; }[]`

- **MS-41** `features/cart/pricing.ts::summarizeCart`

  `(lines: readonly Pick<CartLine, "item" | "issue" | "lineTotal" | "compareAtTotal" | "categoryId">[], couponCode: string | null, now?: number): { readonly itemCount: number; readonly uniqueItemCount: number; readonly invalidCount: number; readonly priceValid: boolean; readonly subtotal: number; readonly compareAtSubtotal: number; readonly productDiscount: number; readonly coupon: { readonly status: "invalid"; readonly amount: 0; } | { readonly status: "expired"; readonly amount: 0; } | { readonly status: "minimum"; readonly amount: 0; } | { readonly status: "active"; readonly amount: number; } | { readonly status: "none"; readonly amount: 0; }; readonly couponDiscount: number; readonly totalDiscount: number; readonly discountedSubtotal: number; readonly shippingCost: 0 | null; readonly shippingStatus: "free" | "pending"; readonly shippingProgress: number; readonly shippingRemaining: number; readonly estimatedTotal: number; readonly currency: "toman"; }`

- **MS-42** `features/cart/pricing.ts::isCheckoutReady`

  `(summary: CartSummary): boolean`

- **MS-43** `features/cart/persistence.ts::decodeCartStorage`

  `(raw: string | null): { state: { items: import("/Users/siavash/Documents/self-learn/kaia/features/cart/model").CartItem[]; settledOrderIds: string[]; couponCode: string | null; }; version: number; } | null`

- **MS-44** `features/cart/store.ts::useCart`

  `(): CartStore`

- **MS-45** `features/cart/store.ts::useCartHydrated`

  `(): boolean`

- **MS-46** `features/cart/store.ts::refreshCartFromStorage`

  `(): Promise<void> | undefined`

- **MS-47** `features/cart/store.ts::readCheckoutCart`

  `(): { items: CartItem[]; settledOrderIds: string[]; couponCode: string | null; }`

- **MS-48** `features/cart/store.ts::synchronizePurchasedCart`

  `(order: { id: string; items: readonly CartItem[]; }): Promise<void> | undefined`

## Wishlist · KA-WIS

- **Data source** — Persisted kaia-wishlist browser IDs.
- **Consumers and routes** — Wishlist panel/buttons and account wishlist. `Header, product cards, /account/wishlist`.
- **Error handling and persistence** — Dedupes valid nonempty strings; stale removed from display via product lookup.
- **Proposed operationIds and mapping** — listWishlist, saveWish, removeWish, mergeWishlist, listProductCards.
- **Frontend change and acceptance** — Keep guest IDs local until approved consent/merge; account list server-owned. See the relevant traceability row and acceptance tests.

- **MS-49** `features/wishlist/store.ts::useWishlist`

  `(): WishlistStore`

## Promotions · KA-PRO

- **Data source** — Fixed demo coupon Map.
- **Consumers and routes** — Cart summary and checkout pricing. `/cart and /checkout`.
- **Error handling and persistence** — Distinguishes none, active, invalid, expired and minimum.
- **Proposed operationIds and mapping** — setCartCoupon, removeCartCoupon and quote validation.
- **Frontend change and acceptance** — Server coupon status replaces evaluated UI totals. See the relevant traceability row and acceptance tests.

- **MS-50** `features/promotions/coupons.ts::normalizeCoupon`

  `(code: string): string`

- **MS-51** `features/promotions/coupons.ts::evaluateCoupon`

  `(code: string | null, subtotal: number, now?: number, lines?: readonly CouponLine[]): { readonly status: "invalid"; readonly amount: 0; } | { readonly status: "expired"; readonly amount: 0; } | { readonly status: "minimum"; readonly amount: 0; } | { readonly status: "active"; readonly amount: number; } | { readonly status: "none"; readonly amount: 0; }`

- **MS-52** `features/promotions/coupons.ts::evaluatePromotion`

  `(coupon: Coupon | undefined, subtotal: number, now: number, lines: readonly CouponLine[]): { readonly status: "invalid"; readonly amount: 0; } | { readonly status: "expired"; readonly amount: 0; } | { readonly status: "minimum"; readonly amount: 0; } | { readonly status: "active"; readonly amount: number; }`

## Destinations and shipping · KA-SHP

- **Data source** — provinces, shippingMethods and commerce config.
- **Consumers and routes** — ShippingForm, saved address selector and policy/FAQ views. `/checkout and /shipping`.
- **Error handling and persistence** — Empty destination methods, current fee from net merchandise; no persistence.
- **Proposed operationIds and mapping** — listDestinations, listShippingOptions.
- **Frontend change and acceptance** — Map stable IDs and localized ETA, revalidate method change. See the relevant traceability row and acceptance tests.

- **MS-53** `features/shipping/service.ts::getDestination`

  `(provinceId: string, cityId: string): { province: { id: string; title: string; cities: { id: string; title: string; }[]; }; city: { id: string; title: string; }; } | undefined`

- **MS-54** `features/shipping/service.ts::availableShipping`

  `(provinceId: string, cityId: string): ({ readonly id: "standard"; readonly title: "ارسال استاندارد"; readonly description: "تحویل عادی در مقصد"; readonly cost: 59000; readonly eta: "۳ تا ۵ روز کاری"; readonly supportsFreeShipping: true; readonly tehranOnly: false; } | { readonly id: "express"; readonly title: "ارسال سریع"; readonly description: "تحویل در بازهٔ کوتاه‌تر"; readonly cost: 99000; readonly eta: "۱ تا ۳ روز کاری"; readonly supportsFreeShipping: false; readonly tehranOnly: false; } | { readonly id: "tehran-special"; readonly title: "ارسال ویژه تهران"; readonly description: "ویژهٔ مقصد شهر تهران"; readonly cost: 149000; readonly eta: "۱ روز کاری"; readonly supportsFreeShipping: false; readonly tehranOnly: true; })[]`

- **MS-55** `features/shipping/service.ts::shippingCharge`

  `(method: ShippingMethod, discountedSubtotal: number): 0 | 59000 | 99000 | 149000`

## Guest and authenticated checkout · KA-CHK

- **Data source** — Pricing product projection, cart storage and form memory; sessionStorage scoped flow ID.
- **Consumers and routes** — Checkout shipping, review and submission. `/checkout, /checkout?step=review`.
- **Error handling and persistence** — Validate and return field errors, blocked stale fingerprint, form cleared by full reload.
- **Proposed operationIds and mapping** — createQuote, readQuote; createOrderSnapshot becomes internal order finalization.
- **Frontend change and acceptance** — Convert normalized form; send revision and return quote expiry. See the relevant traceability row and acceptance tests.

- **MS-56** `features/checkout/catalog.ts::getCheckoutProducts`

  `(): CheckoutProduct[]`

- **MS-57** `features/checkout/model.ts::updateShippingField`

  `(form: ShippingForm, field: ShippingField, value: string): ShippingForm`

- **MS-58** `features/checkout/model.ts::normalizeShippingForm`

  `(form: ShippingForm): ShippingForm`

- **MS-59** `features/checkout/model.ts::validateShipping`

  `(form: ShippingForm): FieldErrors`

- **MS-60** `features/checkout/model.ts::checkoutQuote`

  `<P extends PricingProduct>(items: readonly CartItem[], products: readonly P[], couponCode: string | null, form: Pick<ShippingForm, "provinceId" | "cityId" | "shippingMethodId">, now?: number): { lines: { item: CartItem; product: P | undefined; variant: import("/Users/siavash/Documents/self-learn/kaia/features/products/types").ProductVariant | undefined; unitPrice: number | undefined; previousPrice: number | undefined; priceChanged: boolean; categoryId: import("/Users/siavash/Documents/self-learn/kaia/features/products/types").CategoryId | undefined; issue: string | undefined; lineTotal: number; compareAtTotal: number; }[]; method: { readonly id: "standard"; readonly title: "ارسال استاندارد"; readonly description: "تحویل عادی در مقصد"; readonly cost: 59000; readonly eta: "۳ تا ۵ روز کاری"; readonly supportsFreeShipping: true; readonly tehranOnly: false; } | { readonly id: "express"; readonly title: "ارسال سریع"; readonly description: "تحویل در بازهٔ کوتاه‌تر"; readonly cost: 99000; readonly eta: "۱ تا ۳ روز کاری"; readonly supportsFreeShipping: false; readonly tehranOnly: false; } | { readonly id: "tehran-special"; readonly title: "ارسال ویژه تهران"; readonly description: "ویژهٔ مقصد شهر تهران"; readonly cost: 149000; readonly eta: "۱ روز کاری"; readonly supportsFreeShipping: false; readonly tehranOnly: true; } | undefined; ready: boolean; fingerprint: string; summary: { readonly priceValid: boolean; readonly shippingCost: 0 | 59000 | 99000 | 149000 | null; readonly shippingStatus: "free" | "pending" | "priced"; readonly estimatedTotal: number; readonly itemCount: number; readonly uniqueItemCount: number; readonly invalidCount: number; readonly subtotal: number; readonly compareAtSubtotal: number; readonly productDiscount: number; readonly coupon: { readonly status: "invalid"; readonly amount: 0; } | { readonly status: "expired"; readonly amount: 0; } | { readonly status: "minimum"; readonly amount: 0; } | { readonly status: "active"; readonly amount: number; } | { readonly status: "none"; readonly amount: 0; }; readonly couponDiscount: number; readonly totalDiscount: number; readonly discountedSubtotal: number; readonly shippingProgress: number; readonly shippingRemaining: number; readonly currency: "toman"; }; }`

- **MS-61** `features/checkout/submission.ts::reviewedCheckout`

  `(cart: { items: readonly CartItem[]; couponCode: string | null; }, products: readonly CheckoutProduct[], form: ShippingForm, payment: string): { method: { readonly id: "standard"; readonly title: "ارسال استاندارد"; readonly description: "تحویل عادی در مقصد"; readonly cost: 59000; readonly eta: "۳ تا ۵ روز کاری"; readonly supportsFreeShipping: true; readonly tehranOnly: false; } | { readonly id: "express"; readonly title: "ارسال سریع"; readonly description: "تحویل در بازهٔ کوتاه‌تر"; readonly cost: 99000; readonly eta: "۱ تا ۳ روز کاری"; readonly supportsFreeShipping: false; readonly tehranOnly: false; } | { readonly id: "tehran-special"; readonly title: "ارسال ویژه تهران"; readonly description: "ویژهٔ مقصد شهر تهران"; readonly cost: 149000; readonly eta: "۱ روز کاری"; readonly supportsFreeShipping: false; readonly tehranOnly: true; }; shippingCost: 0 | 59000 | 99000 | 149000; lines: { item: CartItem; product: CheckoutProduct | undefined; variant: import("/Users/siavash/Documents/self-learn/kaia/features/products/types").ProductVariant | undefined; unitPrice: number | undefined; previousPrice: number | undefined; priceChanged: boolean; categoryId: import("/Users/siavash/Documents/self-learn/kaia/features/products/types").CategoryId | undefined; issue: string | undefined; lineTotal: number; compareAtTotal: number; }[]; ready: boolean; fingerprint: string; summary: { readonly priceValid: boolean; readonly shippingCost: 0 | 59000 | 99000 | 149000 | null; readonly shippingStatus: "free" | "pending" | "priced"; readonly estimatedTotal: number; readonly itemCount: number; readonly uniqueItemCount: number; readonly invalidCount: number; readonly subtotal: number; readonly compareAtSubtotal: number; readonly productDiscount: number; readonly coupon: { readonly status: "invalid"; readonly amount: 0; } | { readonly status: "expired"; readonly amount: 0; } | { readonly status: "minimum"; readonly amount: 0; } | { readonly status: "active"; readonly amount: number; } | { readonly status: "none"; readonly amount: 0; }; readonly couponDiscount: number; readonly totalDiscount: number; readonly discountedSubtotal: number; readonly shippingProgress: number; readonly shippingRemaining: number; readonly currency: "toman"; }; } | undefined`

- **MS-62** `features/checkout/submission.ts::createOrderSnapshot`

  `(quote: NonNullable<ReturnType<typeof reviewedCheckout>>, userId?: string): MockOrder`

- **MS-63** `features/checkout/session.ts::readCheckoutSession`

  `(userId?: string): string | null`

- **MS-64** `features/checkout/session.ts::startCheckoutSession`

  `(userId?: string): string`

- **MS-65** `features/checkout/session.ts::clearCheckoutSession`

  `(id: string, userId?: string): void`

## Payment and result · KA-PAY

- **Data source** — Local checkout receipts and pending attempt records.
- **Consumers and routes** — Checkout simulator and result view. `/checkout, /checkout/result`.
- **Error handling and persistence** — Malformed storage throws; session/fingerprint dedupe and optional Web Locks.
- **Proposed operationIds and mapping** — startPayment, readPayment, verifyPayment, receivePaymentCallback; lock becomes transactional concurrency.
- **Frontend change and acceptance** — POS outcome becomes verified server state, read result and recover safely. See the relevant traceability row and acceptance tests.

- **MS-66** `features/payments/service.ts::initiatePayment`

  `(storage: CheckoutStorage, sessionId: string, fingerprint: string, amount: number): import("/Users/siavash/Documents/self-learn/kaia/features/payments/model").PaymentAttempt | { readonly id: string; readonly sessionId: string; readonly amount: number; readonly fingerprint: string; readonly currency: "toman"; readonly status: "pending"; readonly createdAt: number; }`

- **MS-67** `features/payments/service.ts::completeMockPayment`

  `(storage: CheckoutStorage, id: string, sessionId: string, outcome: PaymentOutcome, confirmation?: { fingerprint: string; order: MockOrder; }): import("/Users/siavash/Documents/self-learn/kaia/features/orders/repository").PaymentRecord | undefined`

- **MS-68** `features/payments/service.ts::cancelPayment`

  `(storage: CheckoutStorage, id: string, sessionId: string): import("/Users/siavash/Documents/self-learn/kaia/features/orders/repository").PaymentRecord | undefined`

- **MS-69** `features/payments/service.ts::getPaymentResult`

  `(storage: CheckoutStorage, id: string | null): import("/Users/siavash/Documents/self-learn/kaia/features/orders/repository").PaymentRecord | undefined`

- **MS-70** `features/payments/service.ts::completedPayment`

  `(storage: CheckoutStorage, sessionId: string): import("/Users/siavash/Documents/self-learn/kaia/features/payments/model").PaymentAttempt | undefined`

- **MS-71** `features/payments/service.ts::withCheckoutLock`

  `<T>(task: () => T | Promise<T>): Promise<T>`

- **MS-72** `features/orders/repository.ts::readPayments`

  `(storage: CheckoutStorage): PaymentRecord[]`

- **MS-73** `features/orders/repository.ts::writePayments`

  `(storage: CheckoutStorage, records: PaymentRecord[]): void`

## Orders, tracking and buy again · KA-ORD

- **Data source** — sampleOrders plus successful local receipts.
- **Consumers and routes** — Orders, order detail, account summary and support order selector. `/account/orders, /account/orders/[orderId], /checkout/result`.
- **Error handling and persistence** — Filters owner; malformed receipts throw; reorder skips unavailable.
- **Proposed operationIds and mapping** — listOrders, readOrder, readOrderTracking, readGuestReceipt, reorderItems.
- **Frontend change and acceptance** — Immutable snapshot and event dates; map separate statuses. See the relevant traceability row and acceptance tests.

- **MS-74** `features/orders/model.ts::asRecord`

  `(value: unknown): Record<string, unknown>`

- **MS-75** `features/orders/model.ts::isIdentifier`

  `(value: unknown): value is string`

- **MS-76** `features/orders/model.ts::isMockOrder`

  `(value: unknown): value is MockOrder`

- **MS-77** `features/orders/account-service.ts::orderEvents`

  `(order: MockOrder): readonly import("/Users/siavash/Documents/self-learn/kaia/features/orders/model").OrderEvent[]`

- **MS-78** `features/orders/account-service.ts::trackingTimeline`

  `(order: MockOrder): { status: "pending" | "cancelled" | "confirmed" | "processing" | "readyToShip" | "shipped" | "delivered"; at: number | undefined; state: string; }[]`

- **MS-79** `features/orders/account-service.ts::getOrdersByUserId`

  `(storage: CheckoutStorage, userId: string): MockOrder[]`

- **MS-80** `features/orders/account-service.ts::getOrderByIdForUser`

  `(orders: readonly MockOrder[], userId: string, id: string): MockOrder | undefined`

- **MS-81** `features/orders/account-service.ts::filterOrders`

  `(orders: readonly MockOrder[], filter: OrderFilter): readonly MockOrder[]`

- **MS-82** `features/orders/buy-again.ts::planReorder`

  `<P extends PricingProduct>(items: readonly OrderItem[], products: readonly P[], cart: readonly CartItem[]): { lines: ({ item: OrderItem; available: boolean; price?: undefined; } | { item: OrderItem; available: boolean; price: number; })[]; items: readonly CartItem[]; }`

## Passwordless authentication, registration and account shell · KA-AUT

- **Data source** — Demo account fixtures; sessionStorage kaia-auth, in-memory challenges/proof.
- **Consumers and routes** — Auth form, checkout session gate, account hooks and AuthSessionProvider. `/auth, /account and protected subroutes`.
- **Error handling and persistence** — Typed challenge errors; recovery rejects malformed sessions; safe redirect local.
- **Proposed operationIds and mapping** — requestOtp, resendOtp, verifyOtp, registerUser, readSession, logout; abandon methods remain UI or expire on server.
- **Frontend change and acceptance** — Remove demo-specific trust, set cookie, clear scoped queries on logout. See the relevant traceability row and acceptance tests.

- **MS-83** `features/auth/repository.ts::userFor`

  `(account: DemoAccount): AuthUser`

- **MS-84** `features/auth/repository.ts::readAuth`

  `(storage: AuthStorage): { registered: ("demo-existing" | "demo-registration")[]; session: unknown; invalid: boolean; }`

- **MS-85** `features/auth/repository.ts::writeAuth`

  `(storage: AuthStorage, registered: readonly string[], session?: AuthSession): void`

- **MS-86** `features/auth/repository.ts::getCurrentSession`

  `(storage: AuthStorage, now: number): AuthState`

- **MS-87** `features/auth/repository.ts::createSession`

  `(storage: AuthStorage, account: DemoAccount, registered: readonly string[], now: number): SignedIn`

- **MS-88** `features/auth/repository.ts::logout`

  `(storage: AuthStorage): void`

- **MS-89** `features/auth/service.ts::createMockAuth`

  `(storage: AuthStorage, clock?: () => number): { requestOtp(phone: string): AuthResult<OtpChallenge>; resendOtp(id: string): AuthResult<OtpChallenge>; abandonOtp(id: string): void; verifyOtp(id: string, value: string): AuthResult<Verified>; abandonRegistration(id: string): void; registerUser(id: string): AuthResult<SignedIn>; }`

- **MS-90** `features/auth/service.ts::createMockAuth().requestOtp`

  `(phone: string): AuthResult<OtpChallenge>`

- **MS-91** `features/auth/service.ts::createMockAuth().resendOtp`

  `(id: string): AuthResult<OtpChallenge>`

- **MS-92** `features/auth/service.ts::createMockAuth().abandonOtp`

  `(id: string): void`

- **MS-93** `features/auth/service.ts::createMockAuth().verifyOtp`

  `(id: string, value: string): AuthResult<Verified>`

- **MS-94** `features/auth/service.ts::createMockAuth().abandonRegistration`

  `(id: string): void`

- **MS-95** `features/auth/service.ts::createMockAuth().registerUser`

  `(id: string): AuthResult<SignedIn>`

- **MS-96** `features/auth/service.ts::browserAuth`

  `ReturnType<typeof createMockAuth>`

- **MS-97** `features/auth/redirect.ts::safeReturnUrl`

  `(input: string | null): string`

## Customer profile · KA-PRF

- **Data source** — Demo AuthUser and in-memory display name override.
- **Consumers and routes** — Profile views and session provider. `/account and /account/profile`.
- **Error handling and persistence** — Invalid alias returns undefined; override disappears on full reload.
- **Proposed operationIds and mapping** — readProfile, updateProfile.
- **Frontend change and acceptance** — Server profile with masked phone; map profile into session view. See the relevant traceability row and acceptance tests.

- **MS-98** `features/profile/service.ts::normalizeDisplayName`

  `(value: string): string | undefined`

## Saved addresses · KA-ADR

- **Data source** — Sample plus session-scoped Zustand overrides.
- **Consumers and routes** — Account addresses and checkout saved-address selector. `/account/addresses and /checkout`.
- **Error handling and persistence** — Validation errors, foreign ID ignored or rejected, resets on session change.
- **Proposed operationIds and mapping** — listAddresses, createAddress, updateAddress, deleteAddress, setDefaultAddress; prefill remains local.
- **Frontend change and acceptance** — Address ownership and deterministic default, preserve local input ergonomics. See the relevant traceability row and acceptance tests.

- **MS-99** `features/addresses/service.ts::getAddresses`

  `(userId: string, sessionAddresses?: readonly SavedAddress[]): SavedAddress[]`

- **MS-100** `features/addresses/service.ts::validateAddress`

  `(draft: AddressDraft): { label?: string | undefined; firstName?: string | undefined; lastName?: string | undefined; email?: string | undefined; provinceId?: string | undefined; cityId?: string | undefined; addressLine?: string | undefined; postalCode?: string | undefined; buildingNumber?: string | undefined; unitNumber?: string | undefined; deliveryNotes?: string | undefined; }`

- **MS-101** `features/addresses/service.ts::setDefaultAddress`

  `(addresses: readonly SavedAddress[], userId: string, id: string): SavedAddress[]`

- **MS-102** `features/addresses/service.ts::saveAddress`

  `(addresses: readonly SavedAddress[], userId: string, draft: AddressDraft, makeDefault: boolean, id?: string): SavedAddress[] | undefined`

- **MS-103** `features/addresses/service.ts::removeAddress`

  `(addresses: readonly SavedAddress[], userId: string, id: string): SavedAddress[]`

- **MS-104** `features/addresses/service.ts::prefillAddress`

  `(form: ShippingForm, address: SavedAddress): ShippingForm`

- **MS-105** `features/addresses/store.ts::useAddressSession`

  `(): AddressState`

## Reviews · KA-REV

- **Data source** — Delivered owned orders and in-memory session reviews.
- **Consumers and routes** — Account reviews. `/account/reviews; ratings shown on catalog`.
- **Error handling and persistence** — Invalid eligibility/edit returns undefined, clears on session change.
- **Proposed operationIds and mapping** — listReviews, listReviewEligibility, createReview, updateReview.
- **Frontend change and acceptance** — Persist authoring, map ratings and snapshot card projections. See the relevant traceability row and acceptance tests.

- **MS-106** `features/reviews/service.ts::getReviewableProducts`

  `(orders: readonly MockOrder[], userId: string): import("/Users/siavash/Documents/self-learn/kaia/features/orders/model").OrderItem[]`

- **MS-107** `features/reviews/service.ts::saveReview`

  `(reviews: readonly Review[], orders: readonly MockOrder[], userId: string, productId: string, rating: number, text: string, editing: boolean): Review[] | undefined`

- **MS-108** `features/reviews/store.ts::useReviewSession`

  `(): { data?: { sessionId: string; reviews: readonly Review[]; }; }`

## Notifications and settings · KA-NOT

- **Data source** — Orders, tickets, brand event and per-user v1 localStorage prefs/receipts.
- **Consumers and routes** — Account summary, notification list and settings. `/account, /account/notifications, /account/settings`.
- **Error handling and persistence** — Invalid storage defaults and allowlists keys, no sensitive body in previews.
- **Proposed operationIds and mapping** — listNotifications, markNotificationRead, markNotificationsRead, readNotificationPreferences, updateNotificationPreferences.
- **Frontend change and acceptance** — Backend event source and durable dedupe; preserve unread behavior. See the relevant traceability row and acceptance tests.

- **MS-109** `features/notifications/service.ts::notificationStorageKey`

  `(userId: string): string`

- **MS-110** `features/notifications/service.ts::readNotificationState`

  `(raw: string | null): { preferences: Preferences; receipts: ReadReceipt; }`

- **MS-111** `features/notifications/service.ts::getNotifications`

  `(userId: string, orders: readonly MockOrder[], preferences: Preferences, receipts: ReadReceipt, tickets?: readonly Ticket[]): { readAt: number; id: string; userId: string; type: NotificationType; title: string; description: string; createdAt: number; relatedOrderId?: string; relatedTicketId?: string; isMock: true; }[]`

- **MS-112** `features/notifications/service.ts::getUnreadCount`

  `(rows: readonly Notification[]): number`

- **MS-113** `features/notifications/service.ts::markNotificationsRead`

  `(receipts: ReadReceipt, rows: readonly Notification[], now: number): { [x: string]: number; }`

## Brand and homepage content · KA-BRD

- **Data source** — brandContent and static homepage content.
- **Consumers and routes** — About page and home composition. `/about and /`.
- **Error handling and persistence** — Public fixture, no stores.
- **Proposed operationIds and mapping** — readBrand, optional readHomepage.
- **Frontend change and acceptance** — Preserve mobile/desktop images, story/media projections. See the relevant traceability row and acceptance tests.

- **MS-114** `features/brand/service.ts::getBrandContent`

  `(): BrandContent`

## Journal · KA-JRN

- **Data source** — articleData and product/collection fixtures.
- **Consumers and routes** — Journal index, article view, metadata and sitemap. `/journal and /journal/[slug]`.
- **Error handling and persistence** — Published-only, missing article returns undefined, missing refs omitted.
- **Proposed operationIds and mapping** — listArticles, readArticle, listProductCards, readCollection; anchor and reading time local.
- **Frontend change and acceptance** — Preserve category facets, anchors, explicit publication state and sort. See the relevant traceability row and acceptance tests.

- **MS-115** `features/journal/service.ts::publishedArticles`

  `(articles: readonly Article[]): Article[]`

- **MS-116** `features/journal/service.ts::getArticles`

  `({ q, category }?: JournalQuery): Article[]`

- **MS-117** `features/journal/service.ts::getArticleBySlug`

  `(slug: string): Article | undefined`

- **MS-118** `features/journal/service.ts::getFeaturedArticle`

  `(): Article`

- **MS-119** `features/journal/service.ts::getArticleCategories`

  `(): { id: "style" | "design" | "outdoors" | "collections" | "care"; label: "استایل" | "هنر و طراحی" | "طبیعت و سبک زندگی" | "داستان مجموعه‌ها" | "راهنمای پوشاک"; }[]`

- **MS-120** `features/journal/service.ts::getRelatedArticles`

  `(article: Article): Article[]`

- **MS-121** `features/journal/query.ts::articleHref`

  `(slug: string): string`

- **MS-122** `features/journal/query.ts::parseJournalQuery`

  `(params: JournalParams): JournalQuery`

- **MS-123** `features/journal/query.ts::journalHref`

  `({ q, category }?: Partial<JournalQuery>, anchor?: boolean): string`

- **MS-124** `features/journal/references.ts::getArticleReferences`

  `(article: Pick<Article, "relatedProductIds" | "relatedCollectionIds">): { products: import("/Users/siavash/Documents/self-learn/kaia/features/products/types").Product[]; collections: import("/Users/siavash/Documents/self-learn/kaia/features/collections/types").EditorialCollection[]; }`

- **MS-125** `features/journal/content.ts::articleSections`

  `(article: Pick<Article, "sections">): { title: string; anchor: string; id?: string; paragraphs: readonly string[]; figure?: { image: import("/Users/siavash/Documents/self-learn/kaia/features/products/types").ProductImage; caption?: string; }; quote?: string; }[]`

- **MS-126** `features/journal/content.ts::readingTime`

  `(article: Pick<Article, "intro" | "sections">): number`

## FAQ and help search · KA-FAQ

- **Data source** — Questions and helpCategories, pricing and shipping fixtures.
- **Consumers and routes** — FAQ and help/support pages, fragment follow-up. `/faq and /support`.
- **Error handling and persistence** — Ignores invalid URL params, missing anchor optional.
- **Proposed operationIds and mapping** — listFaqs; findFaq remains projection of list.
- **Frontend change and acceptance** — Stable IDs, published search and shared policy content. See the relevant traceability row and acceptance tests.

- **MS-127** `features/help-center/service.ts::parseFaqQuery`

  `(params: { q?: string | string[]; category?: string | string[]; }): FaqQuery`

- **MS-128** `features/help-center/service.ts::faqHref`

  `(query?: Partial<FaqQuery>, slug?: string): string`

- **MS-129** `features/help-center/service.ts::publishedFaq`

  `(entries?: readonly Faq[]): Faq[]`

- **MS-130** `features/help-center/service.ts::findFaq`

  `(slug: string): Faq | undefined`

- **MS-131** `features/help-center/service.ts::searchFaq`

  `({ q, category }: FaqQuery): Faq[]`

## Public contact · KA-CON

- **Data source** — Static topics and empty channel config.
- **Consumers and routes** — Contact form and contact page. `/contact`.
- **Error handling and persistence** — Validation only; successful input discarded.
- **Proposed operationIds and mapping** — submitContact, readContactChannels.
- **Frontend change and acceptance** — Use bounded validated input and async private routing. See the relevant traceability row and acceptance tests.

- **MS-132** `features/contact/service.ts::validateContact`

  `(input: ContactInput): ContactErrors`

- **MS-133** `features/contact/service.ts::submitMockContact`

  `(input: ContactInput): { ok: false; errors: Partial<Record<"name" | "order" | "channel" | "topic" | "message", string>>; } | { ok: true; errors?: undefined; }`

## Support tickets and returns enquiries · KA-SUP

- **Data source** — Sample conversation plus session in-memory overrides.
- **Consumers and routes** — Ticket list/detail/create, account notifications. `/account/support, /account/support/new, /account/support/[ticketId]`.
- **Error handling and persistence** — Typed errors, scope/expiry check, duplicate IDs and readonly states.
- **Proposed operationIds and mapping** — listTickets, readTicket, createTicket, addTicketMessage, closeTicket.
- **Frontend change and acceptance** — Owner derived from session; efficient history summaries and private messages. See the relevant traceability row and acceptance tests.

- **MS-134** `features/support/service.ts::getTicketsByUserId`

  `(overrides: readonly Ticket[], userId: string): Ticket[]`

- **MS-135** `features/support/service.ts::getTicketByIdForUser`

  `(tickets: readonly Ticket[], userId: string, id: string): Ticket | undefined`

- **MS-136** `features/support/service.ts::isTicketCategory`

  `(value: string): value is TicketCategory`

- **MS-137** `features/support/service.ts::validateTicket`

  `(input: TicketInput, orders: readonly MockOrder[], userId: string): Partial<Record<"category" | "orderId" | "subject" | "description", string>>`

- **MS-138** `features/support/service.ts::createTicket`

  `(auth: AuthState, tickets: readonly Ticket[], orders: readonly MockOrder[], input: TicketInput, submissionId: string, now: number): { ok: false; message: string; } | { ok: true; ticket: Ticket; errors?: undefined; message?: undefined; } | { ok: false; errors: Partial<Record<"category" | "orderId" | "subject" | "description", string>>; message: string; ticket?: undefined; }`

- **MS-139** `features/support/service.ts::addTicketMessage`

  `(auth: AuthState, tickets: readonly Ticket[], id: string, value: string, messageId: string, now: number): { ok: false; message: string; } | { ok: true; ticket: Ticket; }`

- **MS-140** `features/support/service.ts::closeTicket`

  `(auth: AuthState, tickets: readonly Ticket[], id: string, now: number): { ok: false; message: string; } | { ok: true; ticket: Ticket; }`

- **MS-141** `features/support/store.ts::useSupportSession`

  `(): { data?: SupportSessionData; }`

- **MS-142** `features/support/store.ts::clearSupportSession`

  `(sessionId?: string): void`

## Local presentation and browser-only state · KA-LOC

- **Data source** — Catalog and max 8 local recent IDs.
- **Consumers and routes** — Product details and RecentlyViewed. `All routes; /account/settings`.
- **Error handling and persistence** — Sanitizes browser values, misses omitted.
- **Proposed operationIds and mapping** — listProductCards wraps bounded projection; recent history stays local.
- **Frontend change and acceptance** — No telemetry or account history implied. See the relevant traceability row and acceptance tests.

- **MS-143** `features/recently-viewed/actions.ts::getRecentlyViewedProducts`

  `(ids: unknown): Promise<ProductCardData[]>`

- **MS-144** `features/recently-viewed/model.ts::recentProductIds`

  `(value: unknown, currentId?: string): string[]`

- **MS-145** `features/recently-viewed/model.ts::recordProductView`

  `(value: unknown, id: string): string[]`

## Additional UI-owned boundaries

- `features/checkout/draft.tsx` form context remains transient. The proposed quote stores the authoritative server snapshot.
- `features/auth/session-provider.tsx::AuthSessionProvider`, `features/account/data.tsx` and `features/support/use-ticket-actions.ts::useTicketActions` orchestrate customer state and use the adapters above.
- `features/home/newsletter.tsx::Newsletter` validates locally, then resets form. Connect `subscribeNewsletter` only after consent and provider decisions.
- `features/policies/content.ts` and `features/home/content.ts` are data modules. The optional draft `readPolicy` and `readHomepage` serve approved content where activated. Keep the storefront presentation, help fragment navigation and variant size-guide computation local.
- `components/layout/shop-product-panel.tsx` lazily imports catalog fixture panel data during demo. Replace full client projection with public bounded reads. Theme, panel state and recent IDs remain guest-local. 
