# Round 41 — designer only, on fd375ff (2026-12-16)

Designer: 2 high, 3 medium, 5 low. Neither high is in the saving path itself.

| Id | Sev | Finding | Status |
|---|---|---|---|
| D41-1 | HIGH | A goal result was treated as "on screen" on any client page | FIXED — the goal section carries its client; a result for another client becomes a page notice |
| D41-2 | HIGH | An item from an earlier day that was undone appeared nowhere until the next morning | FIXED — it comes back on Today the same day; test fails on the previous code |
| D41-3 | MED | After an unclear result whose button had gone, focus fell to the page title | FIXED — focus goes to the message itself |
| D41-4 | MED | Moving on dropped an in-place error | FIXED — it becomes a page notice until dismissed |
| D41-5 | MED | After Back during a save, nothing said a save was running | FIXED — "Still saving: … — the result will appear here" |
| D41-6 | LOW | Standing warnings carried role=status and were re-announced | FIXED — plain text |
| D41-7 | LOW | Item pages titled "Followed actions" in the browser tab | FIXED — the tab names the item |
| D41-8 | LOW | Unused "2nd try" text | FIXED — removed |
| D41-9/10 | LOW | weight of Next after a broken item; "Why nothing is proposed" heading with a broken item | OPEN |
