# Support ticket state machine

Customer transitions grounded in `features/support/service.ts`: create open, reply moves to awaitingSupport, close is idempotent and resolved/closed cannot receive customer replies. Staff transitions are proposed for D10/D15.

```mermaid
stateDiagram-v2
  [*] --> open: customer creates
  open --> awaitingSupport: customer reply
  open --> awaitingCustomer: approved staff reply
  awaitingSupport --> awaitingSupport: additional customer reply
  awaitingSupport --> awaitingCustomer: approved staff reply
  awaitingCustomer --> awaitingSupport: customer reply
  open --> resolved: approved staff action
  awaitingSupport --> resolved: approved staff action
  awaitingCustomer --> resolved: approved staff action
  open --> closed: customer closes
  awaitingSupport --> closed: customer closes
  awaitingCustomer --> closed: customer closes
  resolved --> closed: customer closes
  closed --> [*]
```

Reject foreign tickets and customer replies to resolved/closed, unauthorized sender or staff transitions, and closed-to-active status changes. On repeat close preserve original data and timestamps.
