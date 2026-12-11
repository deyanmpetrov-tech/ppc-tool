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
| D-H1 | HIGH | Single-key shortcuts cannot be switched off and fire from any focused control (WCAG 2.1.4) | OPEN |
| D-H2 | HIGH | Focus lost on navigation and on the "how calculated" toggle (2.4.3) | OPEN |
| D-H3 | HIGH | Glossary tooltip cannot be dismissed with Escape (1.4.13) | OPEN |
| D-H4 | HIGH | Failed decision invisible when scrolled; raw error text; no retry on load failure | OPEN |
| D-M1 | MED | 10 items: list taller than the screen, selection scrolls out of view | OPEN |
| D-M2 | MED | Selecting an item while scrolled opens its card in the middle | OPEN |
| D-M3 | MED | Arrow keys switch items instead of scrolling | OPEN |
| D-M4 | MED | At 1024×700 sticky bars take 21–29%; reasons list covers the card | OPEN |
| D-M5 | MED | Card is two screens; steps start below the fold; lines ~97 characters | OPEN |
| D-M6 | MED | Card contradicts itself about when to press the primary button | FIXED with J1 (banner text OPEN) |
| D-M7 | MED | Overdue approved changes are not on Today | OPEN |
| D-M8 | MED | Decided rows look like open ones; tick used for a refusal | OPEN |
| D-M9 | MED | Forced-colours mode loses tooltip border, current tab, cell marks | OPEN |
| D-M10 | MED | At 200% zoom choosing an item gives no visible response | OPEN |
| – | low | contrast override under auto-dark; undo border on dark banner; long unbroken names; straight quotes on client page; brand/tabs wrap at 1024; live region recreated; "checked this morning" twice; run-together sentence on client page; Approve stays strongest while refusing | OPEN |

## Security — 2 high, 8 medium, 9 low (HTTP layer, DOM rendering, read-only/no-network held)
| # | Sev | Finding | Status |
|---|---|---|---|
| S-H1 | HIGH | Secret survives scrubbing when a quote sits inside it (`A"W-123456789`): quotes were stripped after the secret pass | OPEN |
| S-H2 | HIGH | Name breaks out of its quotation with look-alike quotes not on the list (U+02EE, U+3003, U+02BC, U+05F2, U+030E, U+2760, U+275F, U+1F676–8) | OPEN |
| S-M1 | MED | Search terms are not scrubbed: a term holding an ID/token reaches screen and log | OPEN |
| S-M2 | MED | Scrubber gaps: `AW_`, en dash, colon, letter before prefix, 10-digit account numbers, googleusercontent client ids, links without scheme, Cyrillic А; ids only anchored at start | OPEN |
| S-M3 | MED | Log rollback/truncation undetected (last line removed, or file emptied) | OPEN |
| S-M4 | MED | Account-set header bypassed by an empty first line | OPEN |
| S-M5 | MED | Empty or non-hex key file accepted; key file permissions unchecked | OPEN |
| S-M6 | MED | Loopback API has no authentication: any local process can read and decide | OPEN |
| S-M7 | MED | Duplicate daily rows double-counted; rows dated after asOf accepted | OPEN |
| S-M8 | MED | Bracket look-alikes (U+301A/B, ⦋⦌, ⸤⸥) break the "type exactly [term]" recipe | OPEN |
| S-L | low | non-finite numbers into the view model; no upper bounds on numbers/arrays; dangling lock symlink creates a file; lock with any live pid blocks start, TOCTOU; existing folders not tightened, key folder may equal data folder; key folder created before the repo check; one altered line drops all later lines; combining marks beyond U+0300–036F; deleted key → second history written into the same file | OPEN |

Statistics review of this round: still running when this file was written.
