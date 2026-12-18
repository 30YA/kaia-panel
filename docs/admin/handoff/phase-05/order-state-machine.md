# Order state machine

Order status is `confirmed`, `cancelled` or `completed`. Payment status is `unpaid`, `pending`, `paid`, `failed` or `cancelled` in the mock projection. Fulfillment runs from `unfulfilled` through `processing`, `picking`, `packed`, `shipped` and `delivered`. Shipment status is `shipped` or `delivered`. Cancellation request and financial follow-up are independent.

| Action | Required source and result |
| --- | --- |
| Start | Confirmed, unfulfilled, paid, consistent and known commitment. Move to processing. |
| Pick | Processing or picking with the same preparation gates. Accept each line once per submission. Move to picking. |
| Pack | Picking with every required quantity picked, a complete required address and method, and no open issue. Record package count and move to packed. |
| Dispatch | Packed, eligible synthetic commitment and no open issue. Create one shipment and move to shipped atomically. |
| Edit shipment | Existing shipped shipment. Update only carrier, tracking and revision. |
| Confirm delivery | Existing shipped shipment, authorized actor and evidence. Move shipment and fulfillment to delivered and mock order to completed. |
| Cancel | Confirmed, pre-dispatch, requested cancellation and eligible synthetic commitment. Set order cancelled and retain fulfillment and payment history. |
| Internal note / issue | Notes are append-only and separately permitted. Record and resolve issues on confirmed orders. An open issue blocks packing and dispatch. |

A cancellation request blocks further preparation. Dispatched orders require approved exception or return handling. Roles, resource scope, version and current inventory evidence are checked again at command time. See [open decisions](open-decisions.md) for mappings and eligibility that need approval.
