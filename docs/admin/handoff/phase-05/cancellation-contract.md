# Cancellation contract

Separate the permissioned request from execution. The pre-dispatch mock asks for a typed reason and accepts an internal explanation. The explanation is required for `other`. An accepted request keeps the order confirmed and blocks preparation until the pending request is resolved. Execution requires permission, an existing request, a matching version, and a commitment the local adapter can safely settle without writing inventory.

Execution marks the order cancelled and records actor, reason, time and an event. Previously paid orders keep payment state and amounts, and set a financial follow-up flag. Orders whose inventory commitment needs release cannot be cancelled by this mock. Shipped and delivered orders require separate exception or return policy. Request decline, expiry, reassignment, post-dispatch cancellation and stock release are pending approval.
