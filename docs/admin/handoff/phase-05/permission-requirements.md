# Permission requirements

Use the [typed permission registry](../phase-02/permission-registry.json) and [draft role matrix](../phase-02/role-permission-matrix.md). Every order operation requires `orders.read` plus the relevant [operation grant](order-api-contract.md). `orders.ship` covers shipment registration. An additional create grant would duplicate that purpose. Private recipient, print, note and shipment reads require independent grants. Packing print adds recipient read.

The fulfillment role runs preparation and shipment registration. Owner can confirm mock delivery and execute eligible cancellation. Support can request cancellation and write notes. Finance reads the order financial summary without preparation grants. Catalog and inventory roles receive no automatic order grants. D15 approval covers role composition and per-resource scoping. The independent Backend must enforce effective permissions on every read and write.
