# Round 31 — final round, fresh reviewers on c97e15b (2026-12-15)

Senior PPC: **37 of 37 (100%)**, no refusals; LOW findings only.
Designer: 2 high, 7 medium, 4 low.
Junior: not run (owner's decision, D57).

## Designer
| Id | Sev | Finding | Status |
|---|---|---|---|
| D31-1 | HIGH | Decisions made from the page carried a press id that the stored-event check rejected, so after a restart they were set aside as untrusted (introduced in round 29) | FIXED — the stored shapes accept the press id; test restarts the desk after page decisions of all four kinds; it fails on the previous code |
| D31-2 | HIGH | A failed "use provisional goal" save was shown inside a closed section | FIXED — the goal section opens on an error and focus goes to the error |
| D31-3 | MED | The skip link put focus on "I will do this" (two Enters approve) | FIXED — it lands on a visible "Your decision on: …" label; Enter records nothing; one Tab reaches the button (browser check) |
| D31-4 | MED | A hung save could lock the desk for about 30 s | FIXED — the resend and read-back wait 5 s each; "Still trying (2nd try)" |
| D31-5 | MED | Reset and goal saves do not read back | OPEN |
| D31-6 | MED | A two-row top bar could cover focused rows | FIXED — top padding and table headers follow the bar's measured height |
| D31-7/8/9 | MED | Today's top block; mixed counts; state names | OPEN |
| D31-10…13 | LOW | locked buttons at full contrast; arrow from Next; U without confirm; focus while disabled | OPEN |

## Senior PPC (37 / 37)
LOW only: #22 confidence wording; #28/#33 Change history fallback and other statuses; #33 one GA4 order;
TEST enquiry timing; GA4 import delay on two-day silences; #35 "agreed amount" wording and field check;
#36 link to the open counting card; detection delay on #30/#37; ad edits create new ads; baseline windows;
rounding of "up to" values. All OPEN.
