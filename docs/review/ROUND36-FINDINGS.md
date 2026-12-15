# Round 36 — designer only, on aa908ce (2026-12-15)

Designer: 1 high, 5 medium, 7 low.

| Id | Sev | Finding | Status |
|---|---|---|---|
| D36-1 | HIGH | A failed goal save or reset was lost after the browser Back button | FIXED — a result whose form left the screen becomes a page-wide notice; a typed goal keeps its error |
| D36-2 | MED | Goal saves and decisions did not lock each other; a late answer could bring back old state | FIXED — one save at a time across decisions, goals and settings |
| D36-3 | MED | The page-wide notice was announced again on every redraw | FIXED — announced the first time only, across pages |
| D36-4 | MED | A decision that succeeded after Back was announced without its name and not shown | FIXED — a page-wide notice names the item and its new state |
| D36-5 | MED | Decision bar not sticky on narrow but tall windows | FIXED — only short windows (≤ 600 px) put it in the flow |
| D36-6 | MED | After a restart of the desk a save said "reload", which leads to the key screen | FIXED — every save path names the missing start key |
| D36-7 | LOW | Skip link after the notice; blocked during a save | FIXED |
| D36-8 | LOW | Wait message spoke of "the last decision" for goal saves | FIXED |
| D36-9 | LOW | "after the cards" above the cards | FIXED — "Also today, without a card" |
| D36-12 | LOW | Goal error focus went to a field without context | FIXED — focus on the error |
| D36-10/11/13 | LOW | table labels and scope; link to the old broken item; link padding in tables | OPEN |
