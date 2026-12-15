# Round 28 — fresh reviewers on d040ee0 (2026-12-15)

Senior PPC: 35 of 37 (94.6%), 0 high, 2 medium.
Junior: 1 unsure screen / 0 unexplained terms / 0 of 5 tasks not unaided.
Designer: 2 high, 8 medium, 5 low — both high about what the desk says after a failed or slow save.

## Senior PPC
| Id | Sev | Finding | Status |
|---|---|---|---|
| P28-1 | MED | #3: the card said the change is read on "the two weeks after your change" (inside learning) on few results, and promised a next step if it works | FIXED — the card now says what the measure already does: skip the learning week, read two weeks, read again on twice the window; "not enough data" is an answer; a next step only after a reading that worked and fresh data still clearly above goal |
| P28-2 | MED | #27: brand card put the whole remaining overspend on the brand campaign | FIXED — the card says the month can still end over with this campaign restored, names the other campaigns (€/day) as a lever, and leaves the choice to the account lead |
| P28-3…14 | LOW | gain label on negatives; wording branch on rejected ads; baseline windows; #22 at least 5 vs 6; result vs spend windows; #35 field check; Change history; TEST enquiry; "switched off"; label for budget cards; GA4 usual level on #7/#17; #3 settings path | label for budget cards FIXED (over budget); rest OPEN |

## Designer
| Id | Sev | Finding | Status |
|---|---|---|---|
| D28-1 | HIGH | After a timeout, "Not saved — try again" could be false if the save landed later | FIXED — the store accepts a decision only for an item that still waits (test: a repeated or different decision is refused, the log does not grow); the message says pressing again is safe |
| D28-2 | HIGH | Only timeouts were read back | FIXED — every failure reads back the stored state |
| D28-3 | MED | Failed Undo and reset said "your decision was not recorded" | FIXED — "Undo not saved — your decision still stands"; "The setting was not reset" |
| D28-4 | MED | Goal and reset paths differ from deciding | PARTLY — reset reads back; goal keeps its own messages |
| D28-5 | MED | Esc left the reasons to reopen on the next render | FIXED |
| D28-6/7 | MED | Today's top block and competing counts | OPEN |
| D28-8 | MED | State names differ | PARTLY — budget cards use "Over budget" in the card text too |
| D28-9 | MED | No sign a save is slow | FIXED — after 4 s "Still saving — the desk is slow; nothing is lost" |
| D28-10 | MED | Tables scroll the client name away at 200% | OPEN |
| D28-11…15 | LOW | busy label on reason; Next before Undo; popover; grey figures; faint borders | OPEN |

## Junior (1 / 0 / 0)
| Id | Finding | Status |
|---|---|---|
| J28-1 | Unsure: budget card "change only once one of them confirms" but not what to press meanwhile | FIXED — "Until then press nothing: the card stays open and comes back on Today tomorrow" |
| J28-2 | Budget card text labelled "Broken — fix first" | FIXED — "Over budget — today" in the card text as in the list |
| J28-3 | Rejected ad: "what you should see" fits only the wording path | OPEN |
| J28-4 | Formula row did not match the calculation in the first days of a month | FIXED — label and period follow the formula used |
| J28-5 | "15% better" was 18% for a sales-per-€1 target | FIXED — the stated step is the real change |
| J28-6/7 | "Postponed" section not shown before use; grey figures | OPEN |
