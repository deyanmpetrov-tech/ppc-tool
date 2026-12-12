# Round 12 — fresh reviewers on commit 46fdead (2026-12-12)

## Senior PPC — 33 of 37 signed (89.2%), up from 54%; negatives 5/5, ads 14/14, tracking 6/8, overspend 8/9, target 0/1
All budget-card arithmetic reconciled.
| # | Sev | Finding | Status |
|---|---|---|---|
| P12-1 | HIGH | A removal seen in the account was sent to the website person as a tag fault; "after 24h the cause is on the website"; client told before the lead knew whether it was planned | FIXED D32 (own steps: Change history, tell the lead; no website message; client message waits) |
| P12-2 | HIGH | Broken counting found late on low-volume accounts (16–40 days) | FIXED D34 (watch line with a ten-minute test: first sign 28 → 16 days median on small accounts) |
| P12-3 | MED | Gain figures not in the evidence table | FIXED (expected gain row with formula on term and target cards) |
| P12-4 | MED | Budget follow-up dated after the month closes | FIXED (looked at again within 3 days) |
| P12-5 | MED | Budget cards: ask the lead who raised it instead of reading Change history; no fallback | FIXED |
| P12-6 | MED | Bid target given to a junior without portfolio, "Limited by budget" and client-intent checks; conversion-value branch on a CPA card; claims too certain | FIXED |
| P12-7 | MED | Disapproval urgency not scaled to value; "Google treats both as a violation" overstated | FIXED D34 (claim softened; broken items ranked by € at stake) |
| P12-8 | MED | Issues in one account judged in isolation; stale baselines; exact-only negatives | FIXED D34 (repeats name the earlier fix date) |
| P12-9 | MED | "This month heading for…" on the 1st with a budget change on record | FIXED (worded as a forecast for the month just started) |

## Junior — 3 unsure / 4 unexplained / 1 of 5 not unaided (round 11: 3 / 11 / 2)
| # | Finding | Status |
|---|---|---|
| J12-1 | "Meets the goal … enough to be sure" while the range crosses the goal | FIXED (legend says what the range means) |
| J12-2 | Overdue rows say "make it" for items whose part was a message | FIXED (own wording for hand-over items) |
| J12-3 | Shop card title in cost wording; BG headline; "Нова цена" | FIXED |
| J12-4 | "Gain of what"; "1,167 people" for clicks; "visitors still converting" (BG "стават клиенти") | FIXED |
| J12-5 | "Measures once more two weeks later" — after what | FIXED (date shown) |
| J12-6 | Pace line read as an instruction | FIXED ("for information, not a step") |
| J12-7 | No fallback when the website contact is unknown; where to find the item for step 7; how to select all campaigns | FIXED |
| J12-8 | Overspending clients without a card get no note on Clients | FIXED D34 |

## Designer — 3 high, 5 medium
| # | Sev | Finding | Status |
|---|---|---|---|
| D12-H1 | HIGH | Decided badges at 75% opacity: 4.14:1 | FIXED |
| D12-H2 | HIGH | Names cut at 60 characters in steps and messages | FIXED (160) |
| D12-H3 | HIGH | Goal error does not name the field; no style for the invalid field; BG example with a point | FIXED |
| D12-M1 | MED | J/K not listed; arrows inert after a decision | FIXED (J/K listed; arrows work from the decision buttons; browser check) |
| D12-M2 | MED | Focus lost and no visible confirmation after a goal save | FIXED |
| D12-M3 | MED | BG top bar wraps | FIXED (nowrap, shorter labels) |
| D12-M4 | MED | Summary pushes the list down | PARTLY (tighter links; quiet-day line) |
| D12-M5 | MED | "What" column cramped on Followed | FIXED |

## Security — 2 high, 4 medium, 8 low
| # | Sev | Finding | Status |
|---|---|---|---|
| S12-H1 | HIGH | GTM/GA4 ids without digits, long separator runs, AW conversion labels passed the scrubber | FIXED D33 (tests) |
| S12-H2 | HIGH | `probe` / `live --shape` printed numbers and raw server errors; manager query outside the per-account try | FIXED (numbers sanitized; every error passes the fixed descriptions) |
| S12-M1 | MED | Two terms differing only in spacing or width dropped a whole account | FIXED (merged on the kept form) |
| S12-M2 | MED | Totals over the limits crashed the live run | FIXED (the account that would cross a limit is left out with a reason) |
| S12-M3 | MED | The access cookie was sent to every local server | FIXED (key in the link fragment, kept in the tab, sent as a header; no cookie) |
| S12-M4 | MED | Configuration could name a write-shaped tool or pass method/path/body | FIXED (only read-named tools; only known arguments; values checked) |
| S12-L | low | look-alike letters in numbers; links with other schemes; key reusable; names unquoted in labels; crash texts for big plans and odd tool lists; no overall deadline; snapshots folder link; lock with another user's pid | FIXED: schemes, crash texts, 30-minute deadline, folder link, lock. OPEN: look-alike digits, reusable key, labels |
