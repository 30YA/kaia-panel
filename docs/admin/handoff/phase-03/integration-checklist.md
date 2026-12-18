# Backend integration checklist

1. Approve D02/D15, D16 and D11; align Admin DTOs and shared identity with the Storefront source.
2. Agree role/resource/field scopes, unique indexes, revision checks, idempotency, transactional writes and safe structured errors.
3. Approve media upload authorization, byte validation, durable storage/renditions and audit.
4. Register approved Admin operations in the existing endpoint infrastructure and replace mock service calls incrementally. Never use Customer endpoints for Admin mutations.
5. Verify production denies ordinary customer identity and old local records. Run acceptance with approved backend sessions, dependencies, conflicts and audit.
6. Agree Inventory integration without changing purchase snapshots or existing SKU.
