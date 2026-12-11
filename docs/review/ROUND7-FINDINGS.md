# Round 7 — fresh reviewers on commit 9d4f84e (2026-12-11)

Status column: FIXED = fix in code and tested; OPEN = not yet done. No fix here has been
re-judged by a fresh reviewer yet.

## Senior PPC — 38 of 42 signed (90.5%)
| # | Sev | Finding | Status |
|---|---|---|---|
| P1 | HIGH | Searches containing the client's name proposed for blocking like any other (3 refusals, incl. one in a remarketing campaign) | FIXED D22: any search in the own-name campaign, or containing a brand word from the plan, goes to the lead; card stops on brand names |
| P2 | HIGH | Cards blind to each other in one account: overspend card read zero results as "too few" while counting was broken (1 refusal) | FIXED D22: overspend card says counting is broken, no money estimate, lead must confirm; tracking card names the one allowed budget change |
| P3 | MED | "Not being shown at all" called a fact while yesterday still had 24–61% of showings | FIXED (wording) |
| P4 | MED | Month-end projection labelled a fact; 7-day mean mixed days before the change | FIXED: projection at the pace since the change; labelled projection |
| P5 | MED | Compound tracking card headline gave the wrong date for the removal | FIXED |
| P6 | MED | "No results" cards re-enable a removed action without asking; primary→secondary and goal membership never named | FIXED |
| P7 | MED | Faults reach small accounts late (16–29 days) | OPEN (statistics) |
| P8 | MED | Exact-match negative: stated gain is an upper bound | FIXED (worded "up to"); interval width OPEN |
| – | low | "1.7 of 100" vs "2%" in the table; account names repeat across the sample | first FIXED; second OPEN (dossier) |

## Junior — 2 unsure screens / 30 unexplained (EN) / 3 of 5 tasks not unaided
Part of this was the material: card screenshots 4–5 were stale files from an older state, sticky
bars were drawn across full-page screenshots, the client page was not photographed, and the text
dossier used different accounts from the screenshots.
| # | Finding | Status |
|---|---|---|
| J1 | Which button after a hand-over ("Ask me again in a week" vs "I will do this" vs "desk looks again on …") | FIXED: one rule — press "I will do this" when your part is done |
| J2 | "account lead" never defined | FIXED (glossary chip) |
| J3 | Followed: "Cannot tell yet" beside "Final reading" | FIXED |
| J4 | Clients: "On plan/Off plan" (goal) vs "over plan" (budget); "Watching — nothing to do" beside a waiting decision; legend named a column that does not exist; BG header said "plan" | FIXED (labels "Meets/Misses the goal") ; unlabelled "Last 4 weeks" figure OPEN |
| J5 | Evidence sentence "If nothing were wrong …" on a winner card | FIXED (reworded) |
| J6 | Stale/overlaid screenshots, missing client page, dossier ≠ screenshots | OPEN (scripts) |
| J7 | "How it was calculated" column in English and in formula form | OPEN |
| J8 | Bid-target card can be followed but not understood | OPEN |
| J9 | BG wording: „бюрото“, „наддаване“, „отчетен“, „в ход“, date wrapping | OPEN |
| J10 | Followed order makes "the last change" ambiguous; Undo not visible there | OPEN |

## Designer — 4 high, 10 medium (text contrast, reflow, primary action pass)
| # | Sev | Finding | Status |
|---|---|---|---|
| D-H1 | HIGH | Single-key shortcuts cannot be switched off and fire from any focused control (WCAG 2.1.4) | FIXED (browser checks for H1-H4) |
| D-H2 | HIGH | Focus lost on navigation and on the "how calculated" toggle (2.4.3) | FIXED (browser checks for H1-H4) |
| D-H3 | HIGH | Glossary tooltip cannot be dismissed with Escape (1.4.13) | FIXED (browser checks for H1-H4) |
| D-H4 | HIGH | Failed decision invisible when scrolled; raw error text; no retry on load failure | FIXED (browser checks for H1-H4) |
| D-M1 | MED | 10 items: list taller than the screen, selection scrolls out of view | FIXED (browser checks for H1-H4) |
| D-M2 | MED | Selecting an item while scrolled opens its card in the middle | FIXED (browser checks for H1-H4) |
| D-M3 | MED | Arrow keys switch items instead of scrolling | FIXED (browser checks for H1-H4) |
| D-M4 | MED | At 1024×700 sticky bars take 21–29%; reasons list covers the card | FIXED (shorter BG label, reasons capped) |
| D-M5 | MED | Card is two screens; steps start below the fold; lines ~97 characters | PARTLY (line length capped; card length OPEN) |
| D-M6 | MED | Card contradicts itself about when to press the primary button | FIXED with J1 (banner text OPEN) |
| D-M7 | MED | Overdue approved changes are not on Today | FIXED (browser checks for H1-H4) |
| D-M8 | MED | Decided rows look like open ones; tick used for a refusal | FIXED (browser checks for H1-H4) |
| D-M9 | MED | Forced-colours mode loses tooltip border, current tab, cell marks | FIXED (browser checks for H1-H4) |
| D-M10 | MED | At 200% zoom choosing an item gives no visible response | FIXED (browser checks for H1-H4) |
| – | low | contrast override under auto-dark; undo border on dark banner; long unbroken names; straight quotes on client page; brand/tabs wrap at 1024; live region recreated; "checked this morning" twice; run-together sentence on client page; Approve stays strongest while refusing | OPEN |

## Security — 2 high, 8 medium, 9 low (HTTP layer, DOM rendering, read-only/no-network held)
| # | Sev | Finding | Status |
|---|---|---|---|
| S-H1 | HIGH | Secret survives scrubbing when a quote sits inside it (`A"W-123456789`): quotes were stripped after the secret pass | FIXED D24 (tests) |
| S-H2 | HIGH | Name breaks out of its quotation with look-alike quotes not on the list (U+02EE, U+3003, U+02BC, U+05F2, U+030E, U+2760, U+275F, U+1F676–8) | FIXED D24 (tests) |
| S-M1 | MED | Search terms are not scrubbed: a term holding an ID/token reaches screen and log | FIXED D24 (tests) |
| S-M2 | MED | Scrubber gaps: `AW_`, en dash, colon, letter before prefix, 10-digit account numbers, googleusercontent client ids, links without scheme, Cyrillic А; ids only anchored at start | FIXED D24 (tests) |
| S-M3 | MED | Log rollback/truncation undetected (last line removed, or file emptied) | FIXED D24 (tests) |
| S-M4 | MED | Account-set header bypassed by an empty first line | FIXED D24 (tests) |
| S-M5 | MED | Empty or non-hex key file accepted; key file permissions unchecked | FIXED D24 (tests) |
| S-M6 | MED | Loopback API has no authentication: any local process can read and decide | FIXED D24 (tests) |
| S-M7 | MED | Duplicate daily rows double-counted; rows dated after asOf accepted | FIXED D24 (tests) |
| S-M8 | MED | Bracket look-alikes (U+301A/B, ⦋⦌, ⸤⸥) break the "type exactly [term]" recipe | FIXED D24 (tests) |
| S-L | low | non-finite numbers into the view model; no upper bounds on numbers/arrays; dangling lock symlink creates a file; lock with any live pid blocks start, TOCTOU; existing folders not tightened, key folder may equal data folder; key folder created before the repo check; one altered line drops all later lines; combining marks beyond U+0300–036F; deleted key → second history written into the same file | OPEN |

## Statistician — 3 high, 5 medium (10 seeds x 20 accounts x 110 scored days = 724 account-months)
| # | Sev | Finding (measured) | Status |
|---|---|---|---|
| T-H1 | HIGH | "Confirmed" verdict: placebo (no change, true effect 0) is confirmed 10-11% on large accounts in the default world, 17-20% harsh, 22-32% when the campaign was picked as worst-looking; nominal 5%. Power for a real fix: small 0-5%, mid 1-16%, large 14-46%. Cause: days resampled as independent; two chances (14 d and 28 d); no dispersion floor above 10 results | FIXED D25 (placebo 0.9% default, 3.7% harsh; test in suite); power still low |
| T-H2 | HIGH | Budget raises lose money when extra clicks are half as efficient: 59 of 66 raises lose at marginal efficiency 0.5 (engine assumes >= 0.7, the same constant as the simulator's harsh value) | FIXED D25 (raise must pay at 50% efficiency; simulator draws 0.4–1.0) |
| T-H3 | HIGH | Harness partly circular and too easy: default weekly CV 0.15 under the engine floor 0.25; quiet accounts never sit on a null boundary; action response, value per result and lag are the same formulas in engine and simulator; planted effects very large; 110 scored days. Harsh world: 1.13 alarms per 20 quiet account-months (0.47 without season/promo overspend), value coverage 70%, 2 harmful | PARTLY D25 (harder default world, harsh reported beside default; shared response formulas and 110-day runs OPEN) |
| T-M1 | MED | Value ranges per kind: default 92-100% (too wide); harsh winner 25%, overspend 43%, term 56%, over-target 93% | OPEN |
| T-M2 | MED | Weekly tests assume independent weeks: size 3-6x nominal under 4-week regimes; normal tail on a t-like statistic; persistence window overlaps 11 of 12 weeks | OPEN |
| T-M3 | MED | Tracking alarm: no over-dispersion, daily looks, outside false-discovery control: 4 false alarms per 724 quiet account-months default, 11-13 with regimes | PARTLY (gamma–Poisson zero probability with rate uncertainty; daily looks and paid-only witness OPEN) |
| T-M4 | MED | Recall: 98% of detectable opportunities caught (93% harsh), but only 25% of planted ones are detectable, 5% at realistic sizes; small accounts 3% | definition adopted; small-account power OPEN |
| T-M5 | MED | Silent exits: campaigns with a bid target, under 49 days of history, terms with one conversion, terms under 20 clicks, client with no conversion ever, winner not at its cap, shops with unknown order value in the term check | OPEN |
| T-L | low | FDR family grows with accounts; `confirmedRight` only checks sign; dead expression in `dispersedTest`; values are "goal euros", not profit; overspend-on-record has no test | OPEN |

Owner's targets as measured by this reviewer: false alarms met in the default world only; value ranges
too wide in default and too narrow in harsh; "never confirmed when not real" missed; zero harmful holds
only inside the engine's own assumption; small accounts honest but nearly silent on opportunities.
