# Proposed domain relationships

Arrows show responsibility and facts crossing boundaries. Current mock performs these joins in services, browser state and fixtures.

```mermaid
flowchart LR
  Catalog --> Inventory
  Catalog --> Cart
  Identity --> Cart
  Identity --> Account
  Identity --> Support
  Cart --> Quote
  Promotions --> Quote
  Shipping --> Quote
  Quote --> Payments
  Payments --> Inventory
  Payments --> Orders
  Orders --> Reviews
  Orders --> Support
  Orders --> Notifications
  Support --> Notifications
  Catalog --> Editorial
  Collections --> Editorial
  Media --> Catalog
  Media --> Editorial
```
