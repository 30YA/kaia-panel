# Admin Finance API · 0.1.0 draft

Proposed mount `/v1/admin`. Review with Backend, Finance, provider owner and security. Follow the [shared conventions](conventions.md) for private responses, opaque IDs, staff sessions and errors. The Admin mock uses a local adapter and these operations are pending approval.

All operations require authenticated staff, `finance.read`, an effective grant listed below and resource scope. Resolve nested IDs against the parent. Apply field authorization before search, counts, serialization and export.

| Operation | Method and proposed path | Additional grant | Response |
| --- | --- | --- | --- |
| adminFinanceSummary | GET `/finance/summary` | `finance.summary.read` | FinanceSummary |
| adminListPayments | GET `/payments` | `payments.read` | Page<PaymentRow> |
| adminGetPayment | GET `/payments/{paymentId}` | `payments.read` | PaymentDetail |
| adminListOrderPaymentAttempts | GET `/orders/{orderId}/payment-attempts` | `orders.read`, `payments.read` | Page<PaymentRow> |
| adminGetOrderFinance | GET `/orders/{orderId}/finance` | `orders.read`, `finance.summary.read` | OrderFinanceProjection |
| adminListRefunds | GET `/refunds` | `refunds.read` | Page<RefundRow> |
| adminGetRefund | GET `/refunds/{refundId}` | `refunds.read` | RefundDetail |
| adminCreateRefund | POST `/payments/{paymentId}/refunds` | `refunds.request`, `refunds.read`, `payments.read` | RefundDetail |
| adminReviewRefund | POST `/refunds/{refundId}/review` | `refunds.review`, `refunds.read` | RefundDetail |
| adminApproveRefund | POST `/refunds/{refundId}/approve` | `refunds.approve`, `refunds.read` | RefundDetail |
| adminRejectRefund | POST `/refunds/{refundId}/reject` | `refunds.reject`, `refunds.read` | RefundDetail |
| adminExecuteRefund | POST `/refunds/{refundId}/execute` | `refunds.execute`, `refunds.read` | ExecutionReceipt and RefundDetail |
| adminRetryRefund | POST `/refunds/{refundId}/retry` | `refunds.retry`, `refunds.read` | ExecutionReceipt and RefundDetail |
| adminCancelRefund | POST `/refunds/{refundId}/cancel` | `refunds.cancel`, `refunds.read` | RefundDetail |
| adminListPaymentNotes | GET `/payments/{paymentId}/notes` | `finance.notes.read`, `payments.read` | Page<Note> |
| adminAddPaymentNote | POST `/payments/{paymentId}/notes` | `finance.notes.create`, `payments.read` | Note and new payment version |
| adminListReconciliationIssues | GET `/finance/reconciliation` | `reconciliation.read` | Page<Issue> |
| adminGetReconciliationIssue | GET `/finance/reconciliation/{issueId}` | `reconciliation.read` | Issue and scoped audit |
| adminRunReconciliation | POST `/finance/reconciliation/runs` | `payments.reconcile`, `reconciliation.read` | RunReceipt |
| adminReviewIssue | POST `/finance/reconciliation/{issueId}/review` | `reconciliation.review`, `reconciliation.read` | Issue |
| adminResolveIssue | POST `/finance/reconciliation/{issueId}/resolve` | `reconciliation.resolve`, `reconciliation.read` | Issue |
| adminDismissIssue | POST `/finance/reconciliation/{issueId}/dismiss` | `reconciliation.resolve`, `reconciliation.read` | Issue |
| adminListSettlements | GET `/finance/settlements` | `settlements.read` | Page<SettlementRow> |
| adminGetSettlement | GET `/finance/settlements/{settlementId}` | `settlements.read` | SettlementDetail |
| adminExportFinance | POST `/finance/exports` | `finance.export` and corresponding resource read | Scoped CSV or asynchronous ExportReceipt |

## Request and response fields

- Lists page by `page, pageSize` and return `items, total, page, pageSize`. The mock sizes are 10, 20, 50 and 100. Sort by relevant occurrence time then ID. Date filters use inclusive local calendar date keys with an explicitly agreed zone. All records and events use UTC RFC 3339.
- Payments accept search over scoped IDs, order number, permitted references and permitted customer display name, status, method, provider, reconciliation state, date and integer amount bounds. Refunds accept search, status, type and date. Issues accept state, type and date. Settlements accept search, provider, status and date. Confirm which timestamp applies per filter and provide explicit filter validation.
- Summary DTO includes confirmed, refunded, net, pending amount, backlog counts, separate captured transaction and linked order counts, daily buckets and attempt distribution. Totals support explicit unknown, partial evidence and integer limits. Define business zone, reporting basis and attribution of discrepancies before approval.
- PaymentRow identifies attempt, linked order, requested and confirmed amounts, method, provider, state, time, reconciliation and scoped reference. PaymentDetail adds verification/capture, refund balances, related attempts, settlement and audit. RefundRow identifies request, payment, amount, type, status, reason, requester, approver, time and version. RefundDetail adds policy actions, scoped reason text, execution attempts and evidence.
- Issue includes stable evidence key retained by Backend, public issue ID, type, seriousness, state, expected and actual amounts, signed difference, reviewer, version, timestamps and history. Settlement lists provider, period, expected, actual, fees, state, date and scoped linked captures. Notes and audit are bounded, append-only resources.
- Command requests carry an opaque `commandId` and expected `version` except reconciliation batch runs. Refund creation adds `refundType, amount, reason, explanation`. Reject, cancel and issue review/resolution require structured reason text. Notes require `text`. Export requests carry resource and the same authorized list criteria.
- Example refund creation body follows.
  ```json
  {"commandId":"staff-attempt-01","version":4,"refundType":"partial","amount":150000,"reason":"cancellation","explanation":"Customer request recorded by support"}
  ```
- Example command receipt body follows.
  ```json
  {"targetId":"refund-01","version":5,"state":"processing","currency":"TOMAN","amount":150000}
  ```

All amounts are bounded safe integers in TOMAN. Keep null unknowns distinct from zero. Agree 401 absent or expired session, 403 forbidden, 404 missing or deliberately concealed, 409/412 stale or incompatible replay, 422 invalid/blocked state or amount, 503 temporary unavailability and an explicit provider-unknown response. Proposed codes include `STALE`, `DUPLICATE`, `CAPACITY`, `SELF`, `EVIDENCE`, `UNKNOWN` and `INCONSISTENT`. Require durable command and provider event deduplication, authorized replay, resource locks and immutable correlated events. See the [Phase 06 handoff](../handoff/phase-06/README.md).
