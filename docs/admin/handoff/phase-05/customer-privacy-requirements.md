# Customer privacy requirements

Restrict the recipient and customer ID, phone, postal code, delivery instructions and customer search terms to authorized operational scope. Present only the name in authorized order lists. Shipment references and internal notes use separate grants. Operational issue text is scoped to processing or notes readers. Cancellation explanations are available to request or execution roles. The picking output has no recipient fields. Packing requires explicit recipient and print grants. Both outputs omit financial fields and notes.

Backend must apply resource and field authorization before fetching or serializing results, including filtering and pagination counts. Define view and print auditing, retention, response cache policy, and handling of printed documents. Exclude PII from URLs, telemetry, generic audit payloads and idempotency lookup keys. Local synthetic browser storage and cache isolation support UI verification.
