# Round 24 — fresh reviewers on a2fd06f (2026-12-15)

Senior PPC: **35 of 37 signed (94.6%)** — second round in a row above 90%; 0 high, 2 medium.
Junior: 1 unsure screen / 0 unexplained terms / 0 of 5 tasks not unaided.
Designer: 1 high, 7 medium, 8 low.

## Senior PPC
| Id | Sev | Finding | Status |
|---|---|---|---|
| P24-1 | MED | #30, #37: the card doubted the website while the client message stated a counting fault as fact; the "website worse" inference came from a difference within noise | FIXED — a site count within noise is now said to be within noise (counting broke; the site test is routine); when the site count is clearly low, the client message says the cause may be counting or checkout/form and that we are testing today |
| P24-2…11 | LOW | detection delay on #30/#37; "once in a thousand" on #22; inference labelled as fact on rejection cards; Final URL column; RSA edits create new ads; Change history filter; TEST enquiry and CRM; #31 window; #35 field check; #3 range clipped at 0; exact "land on budget" alternative | OPEN |

## Designer
| Id | Sev | Finding | Status |
|---|---|---|---|
| D24-1 | HIGH | A failed Undo showed no error on screen and lost focus | FIXED — error shown in the status banner, focus stays on Undo; browser check |
| D24-2 | MED | After Undo, focus on "I will do this" (a second Enter approves) | FIXED — focus goes to the headline |
| D24-3 | MED | After a failed save, focus went to the headline, far from the error | FIXED — focus returns to the button that failed (browser check) |
| D24-4 | MED | Persistent banners re-announced on every render; errors spoken twice | FIXED — source and store banners are `status`; a decision error is announced once |
| D24-5 | MED | The same stuck step shown twice on Today | FIXED — "over a week" counts 7–14 days only; past two weeks one line per step with client and days |
| D24-6 | MED | Different names for the same state | PARTLY — list now says "You said no" like the banner |
| D24-7 | MED | "the lead" vs "account lead" vs "team lead" | PARTLY — Today lines name the account lead; cards still use the explained short form |
| D24-8 | MED | Green banner after "I will do this" reads as done | FIXED — neutral with a warning edge until the effect is measured |
| D24-9…16 | LOW | table semantics; list markup; title-only help; Cmd+C; toggle label; dropped press during save; theme auto; long result cell | Cmd+C FIXED; rest OPEN |

## Junior (1 / 0 / 0)
| Id | Finding | Status |
|---|---|---|
| J24-1 | Unsure screen: two warnings about the same stuck item | FIXED (= D24-5) |
| J24-2 | "1 message about spend over plan" without saying which client | FIXED — the client is named and linked |
| J24-3 | "cannot be forecast while counting is broken" when the open problem is a rejected ad | FIXED — "while something broken is open for this client" |
| J24-4 | Overspend labelled "Broken — fix first" | FIXED — own label "Over budget — today" |
| J24-5 | "How it was calculated" in English in BG | OPEN (formula column is for the lead) |
| J24-6 | EN "step taken on"; learning period worded differently | FIXED |
| J24-7 | Grey figures unexplained | FIXED — legend line |
