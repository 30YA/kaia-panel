# Financial invariants

- Capacity per confirmed capture equals confirmed TOMAN minus successful refunds minus active reserved requests. Unknown or processing requests keep their reserve. Reject invalid, unsafe and over-limit amounts. Use tested overflow checks in aggregates.
- Count amounts once per refund request and provider outcome. Reject conflicting reuse of the same actor and command key. Bind canonical payload, resource, expected version and result. Replay identical accepted intent after checking authorization.
- Return unknown for missing amount or contradictory capacity. Require evidence before dispatch and preserve original capture and order totals. Do not retry unknown outcomes. Retry definitive failures only after a new capacity check.
- Reserve, write command receipt, append audit events and update all affected versions atomically. The mock does a single synchronous browser storage write, independent of order writes. It supports the same tab and does not provide durable or cross-tab concurrency.
- Record actor, target, UTC timestamp, before/after state and correlation. Restrict review explanations and private financial notes. Large or long-running CSV exports require independently authorized Backend jobs and scoped downloads.
