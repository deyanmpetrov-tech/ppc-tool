# Round 33 — designer only, on 47e2c27 (2026-12-15)

Designer: **0 high** (third round in a row), 5 medium, 6 low.

| Id | Sev | Finding | Status |
|---|---|---|---|
| D33-1 | MED | Goal and reset said "not saved" after no answer although the request could still arrive | FIXED — after no answer a mismatch is "not confirmed; pressing again is safe" |
| D33-2 | MED | "Nothing is lost; wait a few seconds" promised too much | FIXED — "This can take up to 20 seconds" |
| D33-3 | MED | Focus dropped to the page while saving | FIXED — the pressed button stays focusable (aria-disabled); the lock stops a second press |
| D33-4 | MED | Wide tables at 200% zoom not reachable by keyboard | FIXED — a table that scrolls sideways becomes a focusable, labelled region |
| D33-5 | MED | Today's summary repeated the no-card count; in-motion line hard to read | FIXED — count only in the list line; "1 step(s) you said "I will do this" to — not yet seen in the account" |
| D33-6…11 | LOW | goal saved announced more than once; goal errors read twice; status banners redrawn; three names for defer; shortcuts popup position; theme label in auto mode | OPEN |
