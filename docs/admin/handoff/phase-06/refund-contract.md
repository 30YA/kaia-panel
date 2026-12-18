# Refund contract

A request requires a confirmed capture with verifiable amount, valid order linkage and sufficient capacity. Full requests consume the original confirmed amount when fully available. Partial requests reserve a strictly smaller positive amount no larger than available capacity. Require an explanation for other reasons and customer agreements. Resolve unresolved capture duplication, amount discrepancy and ambiguous active outcomes before another affected execution.

Staff review, approval, rejection, cancellation, execution and safe retry have distinct grants. The requester cannot approve their own request. Each execution records a separate immutable attempt with start, result, actor and safe references. The synchronous fixture adapter can succeed, definitively fail, return unknown or repeat evidence. The first accepted result for an execution attempt establishes its outcome. Unknown execution retains its reserve and has no retry action. Retry after definitive failure revalidates current capacity and reuses the approved request while appending an attempt.

The production service must reserve and lock capacity, persist provider intent before external dispatch, use a durable provider key and recover dropped replies through authoritative evidence before deciding whether to retry. Financial success updates only financial projections.
