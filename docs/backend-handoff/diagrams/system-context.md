# System context

Current storefront boundary

```mermaid
flowchart LR
  Shopper --> Next["Next.js storefront"]
  Next --> Fixtures["Local TypeScript fixtures and selectors"]
  Next --> Browser["Browser Zustand, storage and checkout simulator"]
```

Proposed independent services

```mermaid
flowchart LR
  Shopper --> Next["Storefront client"]
  Operator --> Admin["Separate admin client"]
  Next --> Api["KAIA backend"]
  Admin --> Api
  Api --> DB["Transactional storage and event outbox"]
  Api --> OTP["OTP delivery provider"]
  Api <--> Payment["Payment provider"]
  Api --> Carrier["Shipping operations or provider"]
  Api --> Media["Approved media storage and CDN"]
  DB --> Worker["Reconciliation and delivery workers"]
  Worker --> Api
```
