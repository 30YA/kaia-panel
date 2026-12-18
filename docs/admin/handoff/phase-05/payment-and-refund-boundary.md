# Payment and refund boundary

Orders display read-only payment state, amount evidence where available, method, reference and verification time. Source-verified amount is nullable and independent of order total. Imported paid fixtures can lack a verified amount. Cancellation preserves all financial data, and paid cancellations flag follow-up for Finance.

Phase 06 owns payment attempts, reconciliation, refund intent, approval, execution and provider evidence. Before connecting either domain, approve denomination, partial and duplicate payment policy, provider authority, refund states and late settlement handling. Keep order, payment and refund revisions and audit linked by authoritative identifiers. [Open decisions](open-decisions.md)
