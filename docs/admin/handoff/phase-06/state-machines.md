# Financial state machines

| Scope | From | Operation | To |
| --- | --- | --- | --- |
| Payment attempt | Initiated, pending or awaiting verification | Authoritative provider evidence outside Admin | Confirmed, failed, cancelled, expired or unknown |
| Refund | Requested | Review | Under review |
| Refund | Under review | Approve by a different actor | Approved |
| Refund | Requested or under review | Reject with reason | Rejected and release reserve |
| Refund | Requested, under review or approved | Cancel with reason | Cancelled and release reserve |
| Refund | Approved | Authorized execute | Processing and append provider attempt |
| Refund | Processing | Verified adapter outcome | Success, definitive failure or unknown |
| Refund | Definitively failed | Authorized retry with current capacity | Processing and append a separate attempt |
| Reconciliation | Open | Assign self with review note | In review |
| Reconciliation | In review | Record result | Acknowledged |
| Reconciliation | Open or in review | Dismiss with reason | Dismissed |
| Reconciliation | Acknowledged, dismissed or ongoing | Material evidence fingerprint changes | Open a new version of the same issue |

Each transition rechecks caller grants and expected version. Terminal refund states retain evidence. Unknown requires authoritative reconciliation outside mock execution. See [refund preconditions](refund-contract.md) and [operation grants](permissions.md).
