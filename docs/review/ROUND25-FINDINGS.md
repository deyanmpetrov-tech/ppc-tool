# Round 25 — fresh reviewers on 02981a0 (2026-12-15)

Senior PPC: **35 of 37 signed (94.6%)** — third round in a row above 90%; 0 high, 2 medium.
Junior: 1 unsure screen / 0 unexplained terms / 0 of 5 tasks not unaided.
Designer: **0 high**, 7 medium, 6 low.

## Senior PPC
| Id | Sev | Finding | Status |
|---|---|---|---|
| P25-1 | MED | #30, #37: Analytics counts every visitor, yet showed fewer results than the ads alone should bring; the card still named Google Ads counting as the cause, and so did the client message | FIXED — whenever the all-visitor count is below the ads-only expectation, no cause is named: counting, checkout/form or both; the test and the client's own count come first; the client message is neutral (this reverses the round-24 wording, D51) |
| P25-2…11 | LOW | result vs spend windows; baseline windows; wording branch on rejected ads needs the lead; P8 date note; P28/33 one-day evidence; P32 "€1.75 over"; P31 previous month; negatives without a lower bound; P3 evidence vs gain | OPEN |

## Designer (0 high)
| Id | Sev | Finding | Status |
|---|---|---|---|
| D25-1 | MED | A double Enter on "No — with a reason" recorded a refusal | FIXED — the reasons open with focus on their label; browser check. Cost: keyboard morning 7 key presses instead of 6 |
| D25-2 | MED | Undo not disabled while saving | FIXED — every decision control in the card is locked |
| D25-3 | MED | After Undo the screen reader heard the button label | FIXED — "Decision undone — the item waits for your decision again" |
| D25-4 | MED | Focused headline had no visible mark | FIXED — accent bar |
| D25-5 | MED | Short status "I will do this" read like the button | FIXED — "Taken on — awaiting change" |
| D25-6 | MED | One action, three names; unused keys string | OPEN |
| D25-7 | MED | Goal column help in `title` only | OPEN |
| D25-8…13 | LOW | table focus at 200%; shortcuts popover; card below list at 200%; repeated link text; arrows on Undo; long list names | arrows on Undo FIXED; rest OPEN |

## Junior (1 / 0 / 0)
| Id | Finding | Status |
|---|---|---|
| J25-1 | Unsure screen: a stuck-step alert above the cards while the headline says broken cards come first | FIXED — "After the cards, also today (no card):" with stuck steps and messages in one list |
| J25-2 | An over-plan client with no message asked for, unexplained | FIXED — Clients cell says a budget card was already made this month |
| J25-3 | "note % over plan" unclear | FIXED — "yellow % over plan cell on Clients" |
| J25-4 | Today said team lead, the item said account lead | FIXED — past two weeks both say: tell the account lead and the team lead today |
| J25-5 | Target ROAS described to the client as a price per order | FIXED |
| J25-6 | Address under the ad text may not be the form page | FIXED — copy the ad's Final URL; look for Contact |
| J25-7 | Grey figures explained only in the legend | OPEN (legend line added in round 24) |
| J25-8 | BG "can't fix it alone" vs EN "not yours to fix" | FIXED |
| J25-9 | BG "отворено счупено" reads oddly | FIXED — "неоправен проблем" |
