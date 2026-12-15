# Round 23 — fresh reviewers on fa92d11 (2026-12-15)

Senior PPC: **35 of 37 signed (94.6%)** — above the 90% target; 0 high, 2 medium.
Junior: 1 unsure screen / 0 unexplained terms / 0 of 5 tasks not unaided (round 22 was 0 / 0 / 0).
Designer: 2 high, 8 medium, 6 low.

## Senior PPC
| Id | Sev | Finding | Status |
|---|---|---|---|
| P23-1 | MED | #23, #31: "near the budget" / "close to what you approved" while the upper figure is up to 23% over | FIXED — "near" only when the upper figure is within 5% of the plan; otherwise "may end above, by up to X; the lead decides whether to cut further" |
| P23-2 | LOW | #31 forecast period differs from "spend per day, now" | OPEN |
| P23-3 | LOW | #22 confidence grade from a different figure than the one shown | OPEN |
| P23-4 | LOW | #28/#33 Change history filter; no Secondary branch | OPEN |
| P23-5 | LOW | #14 "even pausing would not…" reads as hopeless at €0.64 over | OPEN |
| P23-6 | LOW | #35 "agreed amount" is the previous daily budget | OPEN |
| P23-7 | LOW | Disapproval wording branch: an edit creates a new ad; brand copy needs the lead | OPEN |
| P23-8 | LOW | Baseline windows trail the reading date, unexplained | OPEN |
| P23-9 | LOW | #3 client text more certain than a range starting at €0 | OPEN |
| P23-10 | LOW | TEST enquiry enters the client's CRM | OPEN |

## Designer
| Id | Sev | Finding | Status |
|---|---|---|---|
| D23-1 | HIGH | After the last open item is decided, focus lands on Undo; a second Enter undoes | FIXED — focus goes to the card headline; browser check proves Enter after the last decision undoes nothing |
| D23-2 | HIGH | Decision buttons stay enabled while saving; a double click sends two requests | FIXED — one decision at a time, buttons disabled and `aria-busy` while saving; browser check with a double click |
| D23-3 | MED | Approved broken item looks finished in the list | FIXED — taken-on items are no longer muted |
| D23-4 | MED | Same-day steps still say "press I will do this" | FIXED — note above the steps on the day of the decision too |
| D23-5 | MED | Every use of a term is a tab stop | FIXED — first use per card is a tab stop; repeats explain on hover and tap |
| D23-6 | MED | Tooltip can run past the window | FIXED — width capped to the window and shifted left near the right edge |
| D23-7 | MED | Rank not read by screen readers | FIXED — "1 of 3:" read before each item |
| D23-8 | MED | Different names for the same state | PARTLY — "taken on" replaced by 'with "I will do this" pressed'; "Postponed" kept |
| D23-9 | MED | Shortcuts panel may cover focus | OPEN |
| D23-10 | MED | "Also today" links to the whole table | FIXED — with one client, links to that client's page |
| D23-11…16 | LOW | double announcement, Cmd+C, skip link lands on approve, table semantics, number-format hint, long headline | OPEN |

## Junior (1 / 0 / 0)
| Id | Finding | Status |
|---|---|---|
| J23-1 | Where to read the Final URL before Google Ads is open | FIXED — Campaigns → Ads, the address under each ad, or ask the lead |
| J23-2 | "Meets the goal" shown when the range goes well past the goal | FIXED — new state "Better, not yet certain" when the range crosses the goal |
| J23-3 | Unsure screen: "Back within the budget then" next to a 59-day-old step and 68% over plan | FIXED — "Worked for that month", and each month is judged on its own |
| J23-4 | Expired budget step: only "Already handled another way" is offered, which is false | FIXED — the desk closes it on its own as "No longer needed" (test) |
| J23-5 | 48 days not seen is not shown as serious on Today | FIXED — steps unseen for over two weeks: "tell your team lead today" on Today |
| J23-6 | BG "Не го спирай" vs EN "Do not block it" | FIXED |
| J23-7 | Mixed number formats "€9 – €19.30" | OPEN |

Note: one browser run failed once on "the server survives malformed requests" (port briefly in use after a run I stopped); the re-run passed 22 of 22.
