# Round 27 — fresh reviewers on b3a6465 (2026-12-15)

Junior: 2 unsure screens / 0 unexplained terms / 0 of 5 tasks not unaided.
Designer: 2 high, 7 medium, 5 low — both high caused by the round-26 save timeout.
Senior PPC: not run (cards barely changed after 37 of 37 in round 26).

## Designer
| Id | Sev | Finding | Status |
|---|---|---|---|
| D27-1 | HIGH | After the 10 s timeout the desk said "Not saved" although the save may have been written | FIXED — after a timeout the desk reads back what is stored: saved → shown as saved; not saved → "Not saved"; no answer → "not known whether saved; reload before trying again". Browser check with an answer that hangs after the save |
| D27-2 | HIGH | The timer stopped at the headers; a hung body still locked the desk; the first load had no timeout | FIXED — the timer covers the whole answer and the first load (which then shows the load error with Try again) |
| D27-3 | MED | Other cards' buttons silently ignored while saving | FIXED — every decision control on the page is locked while one saves |
| D27-4 | MED | Goal form and reset could be sent twice | FIXED — one request at a time |
| D27-5 | MED | "Yellow cell on Clients" while the link opens the client page | FIXED — "see the Budget box on the client's page" |
| D27-6 | MED | EN "How to undo it" next to the Undo button | FIXED — "How to reverse the change in Google Ads" |
| D27-7 | MED | Long step 1 with branches | OPEN |
| D27-8 | MED | "Ask me again in a week" vs "Postponed" vs L | OPEN |
| D27-9…14 | LOW | error vs refused banner style; arrows on Undo; focus after navigating mid-save; skip link as link; popover at small widths; Clients grouping | focus fallback FIXED; rest OPEN |

## Junior (2 / 0 / 0)
| Id | Finding | Status |
|---|---|---|
| J27-1 | Unsure: a budget step "worked for that month" while the same month is over the plan again | FIXED — verdict "Worked when measured, but over the plan again now", with the date and a pointer to Today |
| J27-2 | EN "the lead" can be read as an enquiry | FIXED — "the account lead" everywhere in the cards |
| J27-3 | Unsure: client page with something broken lists only noise reasons | FIXED — first reason names the open broken item and says proposals that depend on its figures wait |
| J27-4 | No-card items cannot be marked done | FIXED — "nothing to press — each is done once you have sent the message" |
| J27-5 | Step 1 says press "I will do this" before the other steps | FIXED — "press I will do this and skip the remaining steps" |
| J27-6 | BG capital after a colon | FIXED |
