# Order state machine

Current new mock orders start confirmed and paid. Sample tracking renders an ordered lifecycle and cancelled terminal view. Proposed paid-first creation uses confirmed only after finalization. Pending is reserved for a future approved pre-payment order model. D10 owns cancellation and refund policy.

```mermaid
stateDiagram-v2
  [*] --> confirmed: verified settlement
  confirmed --> processing: authorized fulfillment update
  processing --> readyToShip
  readyToShip --> shipped
  shipped --> delivered
  confirmed --> cancelled: if approved
  processing --> cancelled: if approved
  readyToShip --> cancelled: if approved
  delivered --> [*]
  cancelled --> [*]
```

Reject transitions that skip or reverse fulfillment, reopen cancelled/delivered orders, or mark shipped without the agreed fulfillment evidence. Return/refund handling uses a separate approved workflow and never mutates purchase facts.
