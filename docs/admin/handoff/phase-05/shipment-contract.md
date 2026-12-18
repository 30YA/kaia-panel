# Shipment contract

A shipment projection contains its stable ID, order ID, reference number, method title, carrier, tracking reference, dispatch and delivery timestamps, creation and update timestamps, state and revision. The mock admits one shipment per order. A valid tracking value is bounded, trimmed and compared case-insensitively for duplicate shipment references in the fixture store. Confirm provider-specific uniqueness and supported formats before integration.

Register shipment only from packed status using carrier, tracking and actual dispatch time within the allowed timeline. Update tracking and carrier while shipped with a new revision. Delivery requires a separate permission, evidence and a valid dispatch timestamp. The local delivery command records synthetic staff evidence. Provider delivery status, webhook authenticity and precedence remain open.

Lists support order number and tracking search, carrier, status and dispatch-date filters, order links and permissioned details. Tracking URLs require an approved carrier URL policy.
