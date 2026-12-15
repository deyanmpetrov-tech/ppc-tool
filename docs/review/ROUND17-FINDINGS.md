# Round 17 — fresh junior and designer on the screens of commit 8348ff4 (2026-12-15)

## Junior — 0 unsure / 1 unexplained / 0 of 5 not unaided (round 16: 0 / 1 / 0)
The unexplained item was the English formula column ("How it was calculated"); it is now labelled as the
exact formula for the account lead that is not needed to act (like the forwarded message).
| # | Finding | Status |
|---|---|---|
| J17-1 | "Send to" text broken | FIXED (D42: separate fields; test) |
| J17-2 | Undo on an expired budget step brings it back | FIXED (undo, then "Already handled another way") |
| J17-3 | Client miss "sure" vs campaign reasons "chance" | FIXED (says which is which) |
| J17-4 | Formula column in English, unexplained | FIXED (labelled; not needed to act) |
| J17-5 | Two menu paths for Summary | FIXED (Goals → Conversions → Summary everywhere) |
| J17-6 | "Press Undo on the item" without how to get there | FIXED (click its name) |
| J17-7 | "Follow the steps below" while they are folded | FIXED |
| J17-8 | The Clients-list mark not on any screenshot | FIXED (new screenshot) |
| J17-9 | Run-on sentence after the doubt note | FIXED |
| J17-10 | Test enquiry reaches the client without the lead knowing | FIXED (tell the lead you sent it) |

## Designer — 1 high, 5 medium, 7 low; contrast and focus AA
| # | Sev | Finding | Status |
|---|---|---|---|
| D17-1 | HIGH | Recipient lost: the hand-over line was split at the first parenthesis (a round-16 regression) | FIXED (D42; test) |
| D17-2 | MED | Decided card: "follow the steps" vs folded steps; "press I will do this" after it was pressed | FIXED (after-sending line only while open) |
| D17-3 | MED | Stop conditions look like ordinary checks | FIXED ("Check first — stop if one of these is true", warning rule) |
| D17-4 | MED | Broken client sorted mid-table | FIXED |
| D17-5 | MED | Overdue instructions in a narrow cell; no button | PARTLY (says how to reach the button) |
| D17-6 | MED | Two unlabeled yellow boxes, unordered | FIXED (headings; counting first) |
| D17-7 | LOW | Refuse button aria-expanded wrong after an error | FIXED |
| D17-8 | LOW | Two "Today" landmarks | FIXED ("Decisions for today") |
| D17-9 | LOW | Course chips' help only in title | FIXED |
| D17-10 | LOW | Masculine-only forms | PARTLY (the most visible ones) |
| D17-11 | LOW | Summary repeats the count | OPEN |
| D17-12 | LOW | Dates without year; wrapping | OPEN |
| D17-13 | LOW | Top-bar buttons look like links | FIXED (border) |
