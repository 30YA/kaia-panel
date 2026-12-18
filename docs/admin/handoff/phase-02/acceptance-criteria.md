# Acceptance criteria

| ID | Scenario | Expected result |
| --- | --- | --- |
| QA-01 | Missing, malformed, unsupported, expired or disabled local session | No protected UI; expired state cleared; malformed data does not crash. |
| QA-02 | Valid manager or staff, refresh, unsafe return target | Active staff identity restores. Return only to a visible authorized destination. |
| QA-03 | Authenticated account without grants | No unauthorized links or search results. Direct route denies access and offers an authorized return or logout. |
| QA-04 | Logout, expiry or identity/grant change during a request | Old private query state and late writes cannot repopulate current cache. Theme remains. |
| QA-05 | Production without staff backend, seeded browser mock record and development routes | Dashboard blocked on the server; login has no mock form; development examples and demo API unavailable. |
| BE-01 | Independent staff login, wrong credentials, disabled and customer identities, repeated attempts | Only valid eligible staff obtain a fresh session. Invalid identities fail with approved generic errors. Rate limits and audit are effective. |
| BE-02 | Expired/revoked credential, missing grant, wrong resource scope | Approved 401 for unusable staff credentials; 403 or agreed concealment for denied scope; no private data in response. |
| BE-03 | Logout, session fixation, account disable or permission removal | Credentials invalidated per approved scope and timing. Grant changes propagate within agreed bounds. |
| BE-04 | Sensitive mutation, unauthorized origin or cross-origin credentials | Enforce per-operation grants and resource scope, approved origin/CSRF/CORS policy and redacted server audit. |

QA rows are frontend verification targets. BE rows require the approved Backend and are pending integration.
