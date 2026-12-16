# Payment state machine

Demo pending transitions to success, failed or cancelled. Proposed transport adds reconciling and names final success paid.

```mermaid
stateDiagram-v2
  [*] --> pending
  pending --> paid: verified and finalized
  pending --> reconciling: external ambiguity or verified but incomplete
  pending --> failed: verified terminal failure
  pending --> cancelled: verified unpaid cancellation
  reconciling --> paid: converge to single settled order
  reconciling --> failed: confirmed unable to capture
  reconciling --> cancelled: confirmed unpaid and expired or cancelled
  paid --> [*]
  failed --> [*]
  cancelled --> [*]
```

Retry after confirmed failure/cancellation creates a new attempt. Duplicate evidence is a no-op on a terminal attempt. Contradictory late money triggers provider reconciliation and incident/refund handling, with no automatic regression or duplicate order.
