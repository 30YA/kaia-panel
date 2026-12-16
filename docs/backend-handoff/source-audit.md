# Source audit and Phase 10 reconciliation

Extraction basis is storefront commit `0fc3c49c5ce4aed481c020bd0cb40066e6e6cdf6`. The workspace was clean at extraction. The local AGENTS instructions and project conventions were available; the referenced user-level `RTK.md` path did not exist in this environment.

Scope includes `app/` routes/layouts/sitemap/robots, `proxy.ts`, `features/`, shared layout and shop components, `config/`, `lib/`, `.env.example`, `next.config.ts`, package/TypeScript/lint workspace configuration, README and existing docs. Tests include all Node suites, the composed checkout/account/support integration subset, and browser suite scope defined in `package.json` and `tests/browser`. Build metadata and QA evidence are observational context. No real API routes or database client were found; public detail routing does a local existence lookup and emits HTTP 404 before streaming. The only server action found is a bounded recently-viewed product card projection.

| Earlier reference | Source reconciliation |
| --- | --- |
| `docs/backend/domain-models.md` describes mock dates as epoch milliseconds | Account/commerce dates use epoch milliseconds. Catalog creation and journal publication use date-only fixture strings. The new UTC wire format needs an explicit conversion and approval. |
| Earlier cart quote example omitted coupon | `features/checkout/model.ts::checkoutQuote` incorporates current coupon and destination/method in quote fingerprint. Proposed API derives coupon from the cart revision. |
| Phase 10 `api-contracts.md` used cursor-oriented shared list convention and optional page/total | `features/products/catalog/service.ts::queryProducts` has numbered, clamped pages and global facets. Draft binds page/total for products and uses cursor elsewhere as proposed. |
| Earlier draft proposed client `/checkout/confirm` and optional provider-return reference | `features/payments/service.ts::completeMockPayment` records successful attempt + order together. New proposal makes finalization a shared internal verified transaction, reachable from callback/reconciliation or verify. |
| Earlier API described deleting reviews and revoking owned session IDs | Current UI can create/edit reviews and log out current session only. Resource deletion/session device management remain future policy or operator scope. |
| Earlier FAQ and contact requirements used generic content and consent terms | FAQ search additionally folds Persian/Arabic digits. Contact is format validation and discard, with empty public config. Newsletter has browser validity only; explicit recorded consent is a production draft. |
| `docs/backend/domain-models.md` said closed tickets reject updates | The code rejects customer replies in both resolved and closed; repeated closure is idempotent and resolved can close. |
| `docs/backend/domain-models.md` describes receipt notifications broadly | `readNotificationState` v1 accepts brand/order receipt IDs but drops generated support receipt IDs after reload. Backend acceptance requires all owned event types to persist read state. |
| Phase 10 discussed current session/attempt ownership for result | `features/orders/result.tsx::ScopedOrderResult` checks signed-in ownership specifically on success. Failed/cancelled demo records are looked up by local attempt ID and do not carry receipt owner data. Proposed API checks attempt ownership for every state. |
| Existing integration and tests docs contain prior audit results | Current extraction used current scripts and sources. Coverage statements identify named suites rather than inferring unmeasured percentages or inheriting past browser runs. |

Limits include absence of real vendors, infrastructure, production policy, cross-device ownership and actual settlement. Historic report evidence and the new validation run are independent. Shared project artifacts remain source evidence outside the portable package.

## Route and test inventory

- Storefront entry points include home, catalog and details, collections index/details, about, journal index/details, cart, checkout and result, auth and every account subsection, contact, FAQ, help/support, privacy, returns, shipping, terms and size guide. Detail fallback and generic error/not-found/loading routes are presentation infrastructure. Icon, robots and sitemap are Next metadata routes. `proxy.ts` currently gates public detail slugs, while account access checks client demo state.
- Service test files are catalog, product-detail, storefront, editorial, cart, checkout, auth, account and support. `tests/tsconfig.json` emits CommonJS Node tests with strict inherited settings to an ignored Next directory. Integration script reuses checkout, account and support tests. Browser phases 07–10 cover route and form interactions, responsive presentation, ownership checks and mock commerce. Extra Phase 10 scripts cover browser audit and same-origin links, fragments and HTTP metadata.
- Localizers in `lib/format.ts` and phone input normalization in `lib/phone.ts` are presentation/boundary helpers. Content styling, theme, animations, dialogs, asset generation and layout QA have no independent commerce API request.
