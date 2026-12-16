# Payment sequence

Current demo sets simulated outcome locally. Proposed verified payment converges through one finalization path. Provider payload is subject to D04.

```mermaid
sequenceDiagram
  participant UI as Storefront
  participant API as Payment API
  participant PSP as Provider
  participant DB as Durable state
  participant Job as Reconciliation worker
  UI->>API: startPayment with quote and key
  API->>DB: Atomically reserve and persist pending attempt
  API->>PSP: Create hosted payment with stable reference
  API-->>UI: Reference and redirect
  UI->>PSP: Customer hosted payment
  par Provider delivery
    PSP->>API: Authenticated callback
    API->>DB: Durable unique event or replay
    API-->>PSP: Acknowledge accepted delivery
  and Browser returns
    UI->>API: readPayment or verifyPayment
  end
  Job->>PSP: Verify merchant, reference, amount and state
  Job->>DB: Persist authoritative verification evidence
  alt Verified paid
    Job->>DB: Commit order, hold consumption, cart settlement and outbox
    UI->>API: Read paid state and order ID
  else Failed or cancelled verified
    Job->>DB: Mark terminal and release hold once
  else Uncertain or finalization failed
    Job->>DB: Reconcile under existing attempt
    UI->>API: Read pending or reconciling status
  end
```
