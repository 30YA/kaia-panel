# Checkout sequence

The demo shares pure local pricing and saves only the payment/receipt result. Draft server checkout binds price approval and owner across a versioned quote.

```mermaid
sequenceDiagram
  actor Shopper
  participant UI as Storefront
  participant Cart as Cart boundary
  participant Quote as Quote boundary
  participant Pay as Payment boundary
  Shopper->>UI: Guest or authenticated checkout
  UI->>Cart: Read current owned cart
  opt Apply or remove coupon
    UI->>Cart: Mutation with cart revision
  end
  UI->>Quote: List shipping for destination and revision
  Quote-->>UI: Eligible methods and fees
  UI->>Quote: Create quote with recipient, address, method and revision
  Quote->>Cart: Validate authoritative price, coupon and stock
  alt Valid
    Quote-->>UI: Immutable quote and expiry
    Shopper->>UI: Review and accept
    UI->>Pay: Start attempt with quote ID and idempotency key
    Pay->>Pay: Revalidate and acquire hold
    Pay-->>UI: Attempt reference and hosted redirect if available
  else Stale or invalid
    Quote-->>UI: Typed error and re-review path
  end
```
