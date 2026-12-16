# Frontend type declarations

Exact selected type/interface declarations from the pinned source. They reference companion declarations or constants in the named modules. These extracts describe frontend state and domain projections; use the OpenAPI schemas for the proposed wire DTOs and the domain-model document for mapping. Executable demo data and auth configuration are excluded.

## `features/addresses/service.ts`

```ts
export type AddressDraft = Pick<ShippingForm, "firstName" | "lastName" | "provinceId" | "cityId" | "addressLine" | "postalCode" | "buildingNumber" | "unitNumber"> & { label: string };

export type SavedAddress = AddressDraft & { id: string; userId: string; isDefault: boolean; createdAt: number; isMock: true };
```

## `features/addresses/store.ts`

```ts
type AddressState = { data?: { sessionId: string; addresses: readonly SavedAddress[] } };
```

## `features/auth/model.ts`

```ts
export interface AuthUser {
  id: string;
  displayName: string;
  maskedPhone: string;
  isMock: true;
}

export interface AuthSession {
  sessionId: string;
  userId: string;
  createdAt: number;
  expiresAt: number;
  version: typeof authConfig.storageVersion;
  isMock: true;
}

export type AuthState =
  | { status: "initializing" | "expired" }
  | { status: "anonymous"; issue?: "invalid-session" | "storage" }
  | { status: "authenticated"; session: AuthSession; user: AuthUser };

export interface OtpChallenge {
  id: string;
  createdAt: number;
  expiresAt: number;
  resendAvailableAt: number;
  remainingAttempts: number;
  maskedPhone: string;
}

export interface RegistrationProof {
  id: string;
  maskedPhone: string;
}

export type AuthError = {
  code: "phone" | "fixture" | "otp-format" | "incorrect" | "expired" | "locked" | "cooldown" | "invalid-challenge" | "invalid-proof" | "storage" | "unexpected";
  availableAt?: number;
};

export type AuthResult<T> = { ok: true; value: T } | { ok: false; error: AuthError };

export type SignedIn = Extract<AuthState, { status: "authenticated" }>;
```

## `features/auth/repository.ts`

```ts
export type AuthStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export type DemoAccount = (typeof demoAccounts)[number];
```

## `features/auth/service.ts`

```ts
type Attempt = {
  account: DemoAccount;
  challenge: OtpChallenge;
  lockedUntil: number;
  status: "pending" | "consumed" | "retired";
};

type Verified = { kind: "authenticated"; auth: SignedIn } | { kind: "registration"; proof: RegistrationProof };
```

## `features/brand/content.ts`

```ts
interface BrandContent {
  hero: { title: string; description: string; image: ProductImage; mobileImage: ProductImage };
  manifesto: { title: string; text: string };
  story: { title: string; paragraphs: readonly string[]; image: ProductImage };
  philosophy: readonly { title: string; text: string }[];
  process: { title: string; image: ProductImage; steps: readonly { title: string; text: string }[] };
  craftsmanship: { title: string; text: string; images: readonly [ProductImage, ProductImage, ProductImage] };
  values: readonly { title: string; text: string }[];
  invitation: { title: string; text: string; image: ProductImage };
}
```

## `features/cart/model.ts`

```ts
export interface CartItem {
  productId: string;
  variantId: string;
  quantity: number;
  observedPrice?: ProductPriceData;
}

export type CartProduct = Pick<Product, "id" | "slug" | "name" | "categoryId" | "image" | "gallery" | "colors" | "sizes" | "variants" | "priceToman" | "compareAtPriceToman">;

export type PricingProduct = Pick<CartProduct, "id" | "categoryId" | "variants" | "priceToman" | "compareAtPriceToman">;
```

## `features/cart/pricing.ts`

```ts
export type CartLine = ReturnType<typeof resolveCart<CartProduct>>[number];

export type CartSummary = ReturnType<typeof summarizeCart>;
```

## `features/cart/service.ts`

```ts
export type CartCatalog = ReturnType<typeof getCartCatalog>;
```

## `features/cart/store.ts`

```ts
interface CartData {
  items: readonly CartItem[];
  couponCode: string | null;
  settledOrderIds: readonly string[];
}

type CouponStatus = ReturnType<typeof evaluateCoupon>["status"];

interface CartStore extends CartData {
  addItem: (product: CartProduct, variantId: string, quantity: number) => boolean;
  updateQuantity: (key: string, product: CartProduct, quantity: number) => boolean;
  updateVariant: (key: string, product: CartProduct, variantId: string) => boolean;
  removeItem: (key: string) => void;
  clearCart: () => void;
  applyDiscount: (code: string, products: readonly PricingProduct[]) => CouponStatus;
  removeDiscount: () => void;
}
```

## `features/checkout/catalog.ts`

```ts
export type CheckoutProduct = PricingProduct & Pick<Product, "name" | "image"> & {
  variantImages: Readonly<Partial<Record<Product["colors"][number], Product["image"]>>>;
};
```

## `features/checkout/model.ts`

```ts
export interface Recipient {
  firstName: string;
  lastName: string;
  phoneNumber: string;
  email: string;
}

export interface ShippingAddress {
  provinceId: string;
  cityId: string;
  addressLine: string;
  postalCode: string;
  buildingNumber: string;
  unitNumber: string;
  deliveryNotes: string;
}

export type ShippingForm = Recipient & ShippingAddress & { shippingMethodId: string };

export type ShippingField = keyof ShippingForm;

export type FieldErrors = Partial<Record<ShippingField, string>>;
```

## `features/collections/types.ts`

```ts
export interface EditorialCollection extends Collection {
  tagline: string;
  concept: string;
  story: {
    title: string;
    paragraphs: readonly string[];
    image: ProductImage;
    quote?: string;
  };
  hero: ProductImage;
  heroFocus?: string;
  lookbook?: readonly {
    image: ProductImage;
    caption: string;
    productId?: string;
  }[];
  featured?: boolean;
}
```

## `features/contact/service.ts`

```ts
export type ContactInput = Record<"name" | "channel" | "topic" | "order" | "message", string>;

export type ContactErrors = Partial<Record<keyof ContactInput, string>>;
```

## `features/help-center/service.ts`

```ts
type Category = (typeof helpCategories)[number]["id"];

export type HelpLink = { href: string; label: string };

type Faq = {
  slug: string;
  category: Category;
  question: string;
  answer: string;
  links: readonly HelpLink[];
  keywords: string;
  featured: boolean;
  status: "published" | "draft";
};

export type FaqQuery = { q: string; category?: Category };
```

## `features/journal/query.ts`

```ts
export type JournalParams = Record<string, string | string[] | undefined>;

export interface JournalQuery {
  q: string;
  category?: ArticleCategory;
}
```

## `features/journal/types.ts`

```ts
export type ArticleCategory = keyof typeof articleCategories;

export interface ArticleSection {
  id?: string;
  title: string;
  paragraphs: readonly string[];
  figure?: { image: ProductImage; caption?: string };
  quote?: string;
}

export interface Article {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  cover: ProductImage;
  coverFocus?: string;
  category: ArticleCategory;
  tags: readonly string[];
  author: string;
  publishedAt: string;
  status: "draft" | "published" | "archived";
  featured?: boolean;
  intro: string;
  sections: readonly ArticleSection[];
  relatedProductIds?: readonly string[];
  relatedCollectionIds?: readonly string[];
}
```

## `features/notifications/service.ts`

```ts
export type NotificationType = "orders" | "brand" | "support";

export type Preferences = Record<NotificationType, boolean>;

export type ReadReceipt = Record<string, number>;

export type Notification = {
  id: string; userId: string; type: NotificationType; title: string; description: string;
  createdAt: number; readAt?: number; relatedOrderId?: string; relatedTicketId?: string; isMock: true;
};
```

## `features/orders/account-service.ts`

```ts
export type OrderFilter = keyof typeof orderFilters;
```

## `features/orders/model.ts`

```ts
export interface OrderItem {
  productId: string;
  variantId: string;
  productName: string;
  sku: string;
  image: Product["image"];
  color: string;
  size: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export type OrderPricing = Pick<CartSummary, "compareAtSubtotal" | "subtotal" | "productDiscount" | "couponDiscount" | "discountedSubtotal"> & {
  shippingCost: number;
  finalTotal: number;
  currency: "toman";
};

export type OrderStatus = (typeof orderStatuses)[number];

export type PaymentStatus = (typeof paymentStatuses)[number];

export type OrderEvent = { status: OrderStatus; at: number };

export interface MockOrder {
  id: string;
  orderNumber: string;
  createdAt: number;
  userId?: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  events?: readonly OrderEvent[];
  trackingCode?: string;
  items: readonly OrderItem[];
  pricing: OrderPricing;
  shippingMethod: { id: ShippingMethod["id"]; title: string; eta: string };
  paymentMethod: typeof mockPaymentMethod.id;
  isMock: true;
}
```

## `features/orders/repository.ts`

```ts
export type CheckoutStorage = Pick<Storage, "getItem" | "setItem">;

export interface PaymentRecord {
  attempt: PaymentAttempt;
  order?: MockOrder;
}
```

## `features/payments/model.ts`

```ts
export type PaymentOutcome = "success" | "failed" | "cancelled";

export interface PaymentAttempt {
  id: string;
  sessionId: string;
  amount: number;
  currency: "toman";
  createdAt: number;
  fingerprint: string;
  status: "pending" | PaymentOutcome;
}
```

## `features/policies/content.ts`

```ts
export type HelpSection = {
  id: string;
  title: string;
  paragraphs?: readonly string[];
  steps?: readonly string[];
  links?: readonly HelpLink[];
};
```

## `features/products/catalog/query.ts`

```ts
export type CatalogSort = typeof sortOptions[number]["id"];

export type CatalogView = "grid" | "list";

export type CatalogParams = Record<string, string | string[] | undefined>;

export interface CatalogFilters {
  category: CategoryId[];
  collection: CollectionId[];
  color: ColorId[];
  size: ProductSize[];
  minPrice?: number;
  maxPrice?: number;
  inStock: boolean;
  onSale: boolean;
}

export interface CatalogQuery extends CatalogFilters {
  q: string;
  sort: CatalogSort;
  view: CatalogView;
  page: number;
}
```

## `features/products/catalog/service.ts`

```ts
export type CatalogResult = ReturnType<typeof getProductCatalog>;

export type CatalogFilterOptions = CatalogResult["availableFilters"];
```

## `features/products/detail/content.ts`

```ts
export interface SizeGuide {
  fit: string;
  measurements: readonly {
    size: ProductSize;
    chest: number;
    length: number;
    shoulder: number;
    sleeve: number;
  }[];
}
```

## `features/products/types.ts`

```ts
export type CategoryId = "tees" | "hoodies";

export type CollectionId = "nature" | "art" | "cosmos";

export type ProductSize = "S" | "M" | "L" | "XL";

export type ColorId = "black" | "bone" | "cream" | "olive" | "charcoal";

export interface ProductImage {
  src: string;
  alt: string;
}

export type ProductPriceData = Pick<Product, "priceToman" | "compareAtPriceToman">;

export interface ProductVariant {
  id: string;
  sku: string;
  size: ProductSize;
  color: ColorId;
  stock: number;
  price?: ProductPriceData;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  description: string;
  categoryId: CategoryId;
  collectionIds: readonly CollectionId[];
  priceToman: number;
  compareAtPriceToman?: number;
  image: ProductImage;
  gallery?: Partial<Record<ColorId, readonly ProductImage[]>>;
  detail?: {
    note?: string;
    specifications: readonly { label: string; value: string }[];
    care?: readonly string[];
  };
  colors: readonly ColorId[];
  sizes: readonly ProductSize[];
  variants: readonly ProductVariant[];
  salesCount: number;
  rating: number;
  isFeatured: boolean;
  isBestSeller: boolean;
  isNew: boolean;
  createdAt: string;
}

export interface Category {
  id: CategoryId;
  name: string;
}

export interface Collection {
  id: CollectionId;
  name: string;
  description: string;
  image: ProductImage;
}
```

## `features/promotions/coupons.ts`

```ts
type Coupon = {
  kind: "percent" | "fixed";
  value: number;
  minimum?: number;
  maximum?: number;
  expiresAt?: number;
  active?: boolean;
  productIds?: readonly string[];
  categoryIds?: readonly CategoryId[];
};

type CouponLine = {
  item: { productId: string };
  categoryId?: CategoryId;
  issue?: string;
  lineTotal: number;
};
```

## `features/reviews/service.ts`

```ts
export type Review = { userId: string; productId: string; rating: number; text: string; createdAt: number; isMock: true };
```

## `features/shipping/service.ts`

```ts
export type ShippingMethod = (typeof shippingMethods)[number];
```

## `features/support/model.ts`

```ts
export type TicketCategory = keyof typeof ticketCategories;

export type TicketStatus = keyof typeof ticketStatuses;

export type TicketMessage = {
  id: string;
  ticketId: string;
  sender: "customer" | "support" | "system";
  content: string;
  createdAt: number;
  isMock: true;
};

export type Ticket = {
  id: string;
  ticketNumber: string;
  userId: string;
  category: TicketCategory;
  subject: string;
  status: TicketStatus;
  relatedOrderId?: string;
  createdAt: number;
  updatedAt: number;
  closedAt?: number;
  messages: readonly TicketMessage[];
  isMock: true;
};

export type TicketInput = Record<"category" | "orderId" | "subject" | "description", string>;

export type TicketErrors = Partial<Record<keyof TicketInput, string>>;
```

## `features/support/store.ts`

```ts
export type SupportSessionData = { sessionId: string; tickets: readonly Ticket[] };
```

## `features/wishlist/store.ts`

```ts
interface WishlistStore {
  ids: readonly string[];
  add: (id: string) => void;
  toggle: (id: string) => void;
}
```
