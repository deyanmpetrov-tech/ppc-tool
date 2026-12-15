# Round 22 — fresh reviewers on ddeb6b5 (2026-12-15)

Junior: **0 unsure screens / 0 unexplained terms / 5 of 5 tasks unaided** — first clean round.
Senior PPC: 28 of 37 signed (75.7%). Designer: 0 high, 7 medium, 6 low.

## Senior PPC
| Id | Sev | Finding | Status |
|---|---|---|---|
| P22-1 | HIGH | Budget cards gave the upper bound (whole restored cap spent) as the probable result to lead and client; in 4 cases the low end is at or under budget | FIXED — "over" is stated only when even the low end is over (`stillOverLow`); otherwise the range is given |
| P22-2 | MED | Tracking cards without a message block had no route when the lead is unreachable; no 24-hour reminder | FIXED — same-day team lead + 24h reminder; form-broken branch also to team lead |
| P22-3 | MED | Shop website test not decisive; the client's own order count decides | FIXED — ask the lead for the client's order count for the silent days; site concern phrased as possible |
| P22-4 | MED | Conflicting rules on who approves restoring a budget while counting is broken | FIXED — one rule: the lead, or the team lead the same day |
| P22-5 | LOW | Rounding (at least 5 vs 6; 11.6 shown as about 11; P35 figure) | OPEN |
| P22-6 | LOW | Spend periods differ between figure and forecast; previous month's overspend unmentioned | OPEN |
| P22-7 | LOW | Change history filter name unverified | OPEN (cannot verify the live interface from here) |
| P22-8 | LOW | P8 client message lacks the "removal may have been planned" caveat | OPEN |
| P22-9 | LOW | Disapproval baseline period ends weeks before the rejection, unexplained | OPEN |
| P22-10 | LOW | Shared budget: "ask me again in a week" lets overspend run | FIXED — tell the lead today (team lead same day), then defer |

## Designer
| Id | Sev | Finding | Status |
|---|---|---|---|
| D22-1 | MED | Focus lands on Undo after a decision; a double Enter undoes it | FIXED — focus goes to "Next decision" (Undo only when nothing is left); browser check updated |
| D22-2 | MED | Decision buttons far down the tab order | FIXED — "Skip to the decision ↓" link at the top of each open card |
| D22-3 | MED | Today's H1 counts only cards; other work in muted lines | FIXED — "Also today, without a card:" line next to the headline with counts and short action links |
| D22-4 | MED | "Watching" chip looks neutral for clients worse than the goal | FIXED — renamed "Worse, not yet certain", warning colours and "!" glyph |
| D22-5 | MED | Steps pack several branches into one item | OPEN — needs a rewrite of the card texts; next round |
| D22-6 | MED | Broken client page: action link only at the bottom | FIXED — "What to do →" in the status line, linking the broken item |
| D22-7 | MED | Scroll padding fixed while the decision bar grows | FIXED — padding follows the bar's measured height |
| D22-8…13 | LOW | Selected outline, rank number for screen readers, title-only help, BG number format, verdict punctuation, lang on English menu names | OPEN |

## Junior (0 / 0 / 0)
| Id | Finding | Status |
|---|---|---|
| J22-1 | No term underlines in "Check first" and steps | FIXED |
| J22-2 | EN: "conversion" explained on menu and event names | FIXED — quoted names are never marked as terms |
| J22-3 | "Today's Conversions above zero" can be 0 after a correct fix | FIXED — "new conversions within the next few days" |
| J22-4 | "or sent the message" on cards without a message | FIXED |
| J22-5 | Where to find the website address | FIXED — the ads' "Final URL", or ask the lead |
| J22-6 | "The desk will decide" — decide what | FIXED |
| J22-7 | Banner named a note no client had | FIXED — only notes present are named |
| J22-8 | Two forecast formulas | NO CHANGE — the first 3 days of a month use last 7 days × days in month on purpose (too little of the month to project from); stated in the formula column |
| J22-9 | Budget "confirms" — what, and if no one answers | FIXED with P22-4 |
| J22-10 | Disapproval baseline period | OPEN (= P22-9) |
| J22-11 | Counting box: tell the lead about the TEST enquiry | OPEN |
| J22-12 | Report draft offered while counting is broken | FIXED — warning banner on the draft |
