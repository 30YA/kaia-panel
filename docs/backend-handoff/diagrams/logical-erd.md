# Proposed logical ERD

Conceptual identities and cardinalities support [database requirements](../database-requirements.md). Cart owner also permits an independent guest grant. The nullable order owner is deliberate, and checkout inputs evolve into a restricted shipment snapshot.

```mermaid
erDiagram
  CUSTOMER ||--o{ SESSION : has
  CUSTOMER o|--o{ CART : owns
  CUSTOMER o|--o{ CUSTOMER_ORDER : owns
  CUSTOMER ||--o{ SAVED_ADDRESS : owns
  CUSTOMER ||--o{ WISH : saves
  CUSTOMER ||--o{ REVIEW : authors
  CUSTOMER ||--o{ NOTIFICATION : receives
  CUSTOMER ||--o{ TICKET : opens
  CATEGORY ||--o{ PRODUCT : categorizes
  PRODUCT ||--o{ VARIANT : offers
  PRODUCT ||--o{ WISH : references
  PRODUCT ||--o{ REVIEW : receives
  PRODUCT ||--o{ PRODUCT_COLLECTION : belongs
  COLLECTION ||--o{ PRODUCT_COLLECTION : includes
  PRODUCT ||--o{ MEDIA_PLACEMENT : shows
  ASSET ||--o{ MEDIA_PLACEMENT : supplies
  VARIANT ||--|| INVENTORY : tracks
  CART ||--o{ CART_LINE : contains
  VARIANT ||--o{ CART_LINE : identifies
  CART ||--o{ QUOTE : versions
  PROMOTION o|--o{ QUOTE : discounts
  SHIPPING_METHOD ||--o{ QUOTE : rates
  QUOTE ||--o{ PAYMENT_ATTEMPT : authorizes
  PAYMENT_ATTEMPT ||--o{ RESERVATION_LINE : reserves
  VARIANT ||--o{ RESERVATION_LINE : holds
  PAYMENT_ATTEMPT ||--o{ PROVIDER_EVENT : receives
  PAYMENT_ATTEMPT ||--o| CUSTOMER_ORDER : settles
  CUSTOMER_ORDER ||--|{ ORDER_ITEM : snapshots
  CUSTOMER_ORDER ||--|| DELIVERY_SNAPSHOT : fulfills
  CUSTOMER_ORDER ||--o{ ORDER_EVENT : records
  CUSTOMER_ORDER o|--o{ TICKET : concerns
  TICKET ||--|{ TICKET_MESSAGE : contains
  ARTICLE ||--|{ ARTICLE_SECTION : contains
  POLICY ||--|{ POLICY_EDITION : versions
```

Inventory and order history reference stable SKU identities. Order item facts remain complete if a catalog entry is retired. Contact enquiries, FAQ entries, consent records, auth challenge/proof and outbox have independent logical identities covered in the table.
