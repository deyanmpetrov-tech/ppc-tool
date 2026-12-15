# Round 29 — fresh reviewers on b512c13 (2026-12-15)

Junior: **0 unsure screens / 0 unexplained terms / 0 of 5 tasks not unaided** — clean (first clean since round 22).
Senior PPC: 35 of 37 (94.6%), 0 high, 2 medium.
Designer: 2 high, 7 medium, 6 low — both high about a save landing after the page has read back.

## Designer
| Id | Sev | Finding | Status |
|---|---|---|---|
| D29-1 | HIGH | A hung save could still land after the read-back, so "not stored" could be false | FIXED — each press carries an id; on a slow answer the page sends the same press once more and the desk applies each id once (test). Two slow answers: "not confirmed; if received it is recorded once, never twice" — no definite claim |
| D29-2 | HIGH | A second press with a different button after a hidden success showed "Not saved" inside a decided card | FIXED — "Already recorded as: …. Nothing new was saved." |
| D29-3 | MED | One message for no answer and for an error | FIXED — separate messages |
| D29-4 | MED | Goal and reset without the same feedback | OPEN |
| D29-5 | MED | Focus lost after a reset | FIXED — focus on the settings summary |
| D29-6…9 | MED | error banner style; Today hierarchy; state names; top bar 901–1150 px | OPEN |
| D29-10 | LOW | Undo before Next decision | FIXED — Next first |
| D29-11…15 | LOW | arrows; postponed date; goal help; table padding; long step 1 | OPEN |

## Senior PPC
| Id | Sev | Finding | Status |
|---|---|---|---|
| P29-1 | MED | #8: "the last result can be a day or two before the switch-off" while results stopped 16 days before the removal | FIXED — when the gap is over 2 days the card says the removal does not explain the silence and to test the form |
| P29-2 | MED | #31: impossible period "1 Oct – 30 Sept" on the first day of a month (my round-28 change) | FIXED — on the first day the period is the recent days the pace comes from, and the formula says nothing of the month is spent yet |
| P29-3…15 | LOW | #3 day count; gain vs money moved; match types; disapproval "page works" branch; Final URL column; ad edits; Change history; #33 one order; TEST enquiry; result windows; brand impression share; detection speed; hedged wording on #7/#17 | OPEN |

## Junior (0 / 0 / 0)
Findings J29-1…7 are friction only. BG-1 (heading without "in Google Ads") FIXED. Others left unchanged on
purpose: changes to texts the junior reads have caused new unsure screens in most rounds; the next round
must be clean for the stopping rule.
