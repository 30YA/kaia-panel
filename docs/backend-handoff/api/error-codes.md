# Error codes

Errors use JSON `{ code, message, requestId, fieldErrors?, retryAfterSeconds? }`. Each field error contains a JSON Pointer `field`, stable machine `code` and bounded safe `message`. `message` is suitable for diagnostics; the storefront uses Persian translations and a fallback. Avoid submitted data and internal details.

| HTTP | Codes and meaning |
| --- | --- |
| 400 | `MALFORMED_REQUEST` for invalid syntax, media format or transport-level input. |
| 401 | `AUTH_REQUIRED`, `SESSION_EXPIRED` or `PAYMENT_EVENT_INVALID`. Reauthenticate on expired customer session; ignore unauthenticated provider payload. |
| 403 | `FORBIDDEN` for denied action/scope or CSRF; `REVIEW_INELIGIBLE` for missing owned delivered purchase. |
| 404 | `NOT_FOUND` for unavailable resource, unpublished content or foreign object. |
| 409 | `CONFLICT`, `CART_REVISION_STALE`, `OUT_OF_STOCK`, `PRICE_CHANGED`, `QUOTE_EXPIRED`, `IDEMPOTENCY_CONFLICT`, `OTP_EXPIRED`, `REGISTRATION_PROOF_INVALID`, `REVIEW_EXISTS`, `TICKET_NOT_WRITABLE`. Refresh or resolve conflict; preserve pending payment reference. |
| 422 | `VALIDATION_FAILED`, `OTP_INVALID`, `COUPON_INVALID`, `COUPON_EXPIRED`, `COUPON_MINIMUM`, `SHIPPING_UNAVAILABLE`. Surface field-level hints where applicable. A foreign order link supplied to ticket creation receives a generic `/orderId` validation message. |
| 429 | `RATE_LIMITED`, `OTP_COOLDOWN`, `OTP_ATTEMPTS_EXHAUSTED`. Return delta seconds via Retry-After and optional safe JSON hint. |
| 500/503 | `INTERNAL_ERROR` for unexpected transaction/platform failure and `UPSTREAM_UNAVAILABLE` for dependency outage. Preserve request reference, roll back partial local changes, reconcile uncertain provider writes. |

A verified failed or cancelled payment is an authoritative payment state with HTTP 200 on read/verification. An unsettled capture may be `reconciling`. A successful response for an accepted callback is 204, including verified duplicate deliveries.
