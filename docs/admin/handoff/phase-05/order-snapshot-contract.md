# Historical snapshot contract

- Item projection includes historical name, SKU, color, size, optional historical image reference and alternative text, quantity, unit amount, discount and line amount. A missing image renders a placeholder. Product links are optional and only appear for resolvable, readable records.
- Customer and shipping snapshots use purchase-time values. Historical reference IDs can exist without a recipient or address. Address includes recipient, city, province, address text and optional phone, postal code and delivery instructions.
- Shipping snapshot carries the purchased method ID, title and optional estimated delivery text. Updating a shipment never rewrites the purchased method.
- Financial projection uses safe nonnegative integer TOMAN values and nullable unknowns. Keep item subtotal, product discount, coupon discount, shipping, order total, paid and refunded separately. Confirm line and aggregate gross/net semantics with Finance before integrating. The mock subtotal follows supplied line amounts. Payment state alone does not establish a paid amount.
- Read status, aggregate version and live commitment beside snapshots. Fulfillment, cancellation, notes, catalog changes and stock reads preserve purchase data. Corrections to purchase snapshots require an approved, auditable Backend policy.
