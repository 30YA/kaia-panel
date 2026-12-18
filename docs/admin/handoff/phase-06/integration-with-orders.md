# Integration with Orders and Dashboard

Read stable order IDs and historical payable and cancellation facts from Phase 05. Finance owns verified capture, refund and settlement facts. Authorized order projections show linked attempts and captures, successful and pending refunds, net received, review issues and follow-up. Unverified history stays unknown and cannot initiate a refund.

Paid cancellation keeps the original payment and fulfillment history. Finance derives a follow-up issue using confirmed evidence, so no automatic refund request or money movement occurs. Follow-up clears after a complete supported refund when the underlying evidence is consistent. Finance writes neither order nor inventory state.

The finance overview and main dashboard query the same projections. Dashboard values are scoped by Finance summary permission. Counts and amounts use Tehran business days until reporting ownership approves a zone. Break out order payable, confirmed received, refundable capacity and net; those concepts have distinct owners and meanings.
