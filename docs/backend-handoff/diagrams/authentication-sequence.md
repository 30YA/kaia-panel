# Authentication sequence

Current demo validates locally against fixtures and stores session metadata in sessionStorage. Proposed flow uses server-backed challenges and session credentials.

```mermaid
sequenceDiagram
  actor Shopper
  participant UI as Storefront
  participant API as Auth boundary
  participant SMS as OTP provider
  participant Store as Identity store
  Shopper->>UI: Enter mobile
  UI->>API: requestOtp
  API->>Store: Throttle and write bounded challenge
  API->>SMS: Deliver generated code
  API-->>UI: Challenge ID and timing
  UI->>API: verifyOtp
  API->>Store: Check expiry, verifier and consume atomically
  alt Existing identity
    API-->>UI: Session cookie and user projection
  else Verified new identity
    API-->>UI: Single use registration proof
    UI->>API: registerUser
    API->>Store: Consume proof and create identity
    API-->>UI: Rotated session and user projection
  else Expired, invalid or exhausted
    API-->>UI: Safe verification or retry error
  end
  UI->>API: readSession then authorized requests
  UI->>API: logout
  API->>Store: Revoke current session
```
