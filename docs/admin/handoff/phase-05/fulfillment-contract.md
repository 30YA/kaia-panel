# Fulfillment contract

The queue filters confirmed, undispatched orders by operational lane and defaults to oldest first. Lanes are ready, preparing, ready to pack, ready to ship and blocked. Unknown or contradictory inventory, unpaid orders, open issues and pending cancellation are surfaced as blocked. Filters and metrics apply to the requested result set before pagination.

Picking submits a complete map of order line IDs and verified quantities. Quantities must be safe nonnegative integers within ordered units. Partial progress is retained. Packing requires exact counts, required address fields and shipping method. Record actor, time and positive package count. An issue has a type, optional related line, internal description, reporter, timestamps and resolution action.

Picking print data includes required/picked quantities and historical SKUs. Packing print data includes the minimum recipient and delivery fields plus lines and quantities. A4 RTL printing uses the browser. Label generation, invoices and provider collection depend on separate contracts.
