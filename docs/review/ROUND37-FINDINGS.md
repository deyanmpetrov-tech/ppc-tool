# Round 37 — designer only, on e2f55fb (2026-12-16)

Designer: **0 high**, 5 medium, 9 low.

| Id | Sev | Finding | Status |
|---|---|---|---|
| D37-1 | MED | Resetting a setting dropped focus | FIXED — the pressed reset button keeps focus (aria-disabled) and shows progress |
| D37-2 | MED | A redraw during a reset made it look finished; other presses said nothing | FIXED — the lock and label are re-applied on every redraw; a press during a save says "still saving" |
| D37-3 | MED | Goal errors announced twice (alert + focus) | FIXED — carried by focus only (browser check: focus on the field or the error) |
| D37-4 | MED | "Goal saved" announced up to three times | FIXED — said once, by focus on the confirmation |
| D37-5 | MED | Correcting a goal from the form wiped the stored value per result and margin | FIXED — fields the form does not show are kept; test fails on the previous code |
| D37-6 | LOW | "Not confirmed" although the read-back shows the item still waiting | FIXED — "Not recorded yet … pressing again is safe" |
| D37-7 | LOW | With nothing left, Tab+Enter from the headline reached Undo | FIXED — focus goes to the page title |
| D37-8 | LOW | No visible slow state on reset | FIXED |
| D37-9…14 | LOW | back link and tab for postponed items; empty settings header; settings hard to find; three names for postpone; scroll regions after resize and popover at 200%; title-only help | OPEN |
