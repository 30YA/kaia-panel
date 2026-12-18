# Draft stock count contract

Count has immutable ID, status draft/applied/cancelled, notes, version, actor/time for creation and completion, and one or more distinct lines. Each line stores stable variantId, expected stock and expected version captured at creation, nullable counted quantity, reason and note. Discrepancy is counted minus expected when counted exists. Positive and negative differences require a reason at apply. Captured baselines and line membership are not editable; cancel/recreate stale counts.

Update only the draft count data. Apply validates the current count version, all line versions, nonnegative integer quantities, uniqueness, complete reasons and retained reservation floor. Apply all rows in one transaction. One nonzero discrepancy produces one movement; unchanged rows produce none. Exact replay returns the original count. Applied and cancelled counts are immutable. Approval or separation of duties remains open.
