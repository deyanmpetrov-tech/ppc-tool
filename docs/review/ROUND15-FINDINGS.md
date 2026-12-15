# Round 15 — four fresh reviewers on commit e28ff2c (2026-12-15)

## Senior PPC — 37 of 37 signed (100%), second round in a row; no high or medium
All budget, negative, bid-target and ad arithmetic reconciled; menu paths match the current interface.
| # | Sev | Finding | Status |
|---|---|---|---|
| P15-1 | LOW | Day count vs period on one target card | OPEN |
| P15-2 | LOW | Certainty band vs cautious expectation on one tracking card | OPEN |
| P15-3 | LOW | "No warning" expected after a known removal | OPEN |
| P15-4 | LOW | "No recent conversions" appears only after ~7 days | OPEN |
| P15-5 | LOW | "About 1 a day" for 1.6 a day | FIXED (one decimal) |
| P15-6 | LOW | Reading the Final URL opens the editor | FIXED (read it in the ad preview) |
| P15-7 | LOW | Time windows differ inside budget cards | OPEN |
| P15-8 | LOW | Ad-rejection baseline older than the rejection | OPEN (rejection date not in the data read) |
| P15-9 | LOW | "€7 instead of €28" vs actual €11 spend | OPEN |
| P15-10 | LOW | Exact negatives also miss spellings and plurals | FIXED |
| P15-11 | LOW | "Limited by budget" reason backwards | FIXED |
| P15-12 | LOW | Bid-target read after 2 weeks may be too early | OPEN |

## Junior — 0 unsure / 1 unexplained / 1 of 5 not unaided (round 14: 1 / 3 / 2)
| # | Finding | Status |
|---|---|---|
| J15-1 | Theme button keeps "Dark theme" while dark is on | FIXED (names the theme it switches to) |
| J15-2 | Dates 23 / 24 / 25 Oct on one card | FIXED (the last counted date everywhere; click-date note) |
| J15-3 | "Switched off" vs "removed"; website message on a removed action | FIXED ("switched off or removed"; the message says it is only for the warning step) |
| J15-4 | Two counting cards with different flows | PARTLY (same branches; test step only when the site counter is also low) |
| J15-5 | "Something is broken" on Clients vs "Misses the goal" on the client page | FIXED (one status in both places; overspend stays in the month column) |
| J15-6 | One campaign both "short of budget" and "too expensive" | FIXED (merged whatever the reasons) |
| J15-7 | A budget fix "Fixed" while the client is over again | FIXED ("Back within the budget then") |
| J15-8 | The "Counting? Check" box not shown anywhere | OPEN (no practice day has one; text is in the guide) |
| J15-9 | "Expected saving… no longer spent" | FIXED ("Expected gain") |
| J15-10 | "Your part ends here" before a later appeal | FIXED |
| J15-11 | Undo mentions changing the strategy in step 5 | FIXED (removed) |
| J15-12 | €0 lower bound with "Good evidence" | OPEN |
| J15-13 | Decided card still says "press I will do this" | FIXED (note above the steps) |
| J15-14 | "Evidence does not convince me" on fact cards | FIXED (not offered there) |
| J15-15 | Formulas in English in the BG evidence | OPEN |
| J15-16 | Shop with counting fixed shows "Not enough data" | OPEN |
| J15-17 | Ad baseline dates unexplained | OPEN (as P15-8) |
| J15-18 | "Learning" and "Match type" unexplained | FIXED (glossary) |

## Designer — 0 high, 6 medium, 6 low; contrast passes AA in both themes
| # | Sev | Finding | Status |
|---|---|---|---|
| D15-1 | MED | Status differs between Clients and the client page | FIXED |
| D15-2 | MED | Decided items keep "fix first" | FIXED (neutral badge) |
| D15-3 | MED | Two summary links with overlapping counts | FIXED (one line, one link) |
| D15-4 | MED | Long bold text in a narrow Followed column | FIXED |
| D15-5 | MED | Legend open by default | FIXED (closed) |
| D15-6 | MED | Single-key decisions on by default | FIXED (off until switched on; arrows always work) |
| D15-7 | LOW | Steps after a decision | FIXED (with J15-13) |
| D15-8 | LOW | Theme state not visible | FIXED (label names the target theme) |
| D15-9 | LOW | Shortcut toggle announced twice | FIXED |
| D15-10 | LOW | Main nav named after the app | FIXED ("Sections") |
| D15-11 | LOW | Legend by colour | FIXED (by content) |
| D15-12 | LOW | Evidence toggle easy to miss | FIXED (bordered button) |

## Security — 0 high, 3 medium, 3 low
| # | Sev | Finding | Status |
|---|---|---|---|
| S15-1 | MED | Google tag ids (GT-) and Merchant ids (MC-) not removed | FIXED (tests) |
| S15-2 | MED | Fail-closed check counted markers, so one removal could "pay for" another | FIXED (each identifier found in the joined text must be gone from the output; tests) |
| S15-3 | MED | A budget change without an old amount became "raised from €0" → "set €1 a day" | FIXED (not recorded without both amounts; the check requires a positive old amount; test) |
| S15-4 | LOW | Empty or overlong names in the merged line | FIXED |
| S15-5 | LOW | Over-plan figures without their formula | FIXED (source line under the note) |
| S15-6 | LOW | Messy markers; other-script digits dropped silently | FIXED (one marker; digits marked) |
