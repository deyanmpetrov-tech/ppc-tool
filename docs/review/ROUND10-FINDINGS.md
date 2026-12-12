# Round 10 — fresh reviewers on commit 0f457be (2026-12-12)

## Junior — 3 unsure screens / 15 unexplained (EN) / 1 of 5 tasks not unaided
Best result so far (round 7: 2 / 30 / 3). Not yet clean; the stopping rule needs 0 / 0 / 0 twice.
| # | Finding | Status |
|---|---|---|
| J10-1 | Empty "()" after "up to about €560 a month" | FIXED |
| J10-2 | Tracking headline said "neither counter recorded any" while the site counter showed 2 (the "fewer than expected" case reused the "silent" headline); EN "last full day with nothing counted began on" | FIXED (own headline; plain "nothing counted since") |
| J10-3 | Client page "Why nothing is proposed" under a live proposal; one campaign listed twice | FIXED ("Why nothing else is proposed"; duplicates removed) |
| J10-4 | Clients row for a client without a goal: "at most €0 per order", "heading for €595 of €0", provisional chip | FIXED ("No goal yet", "no agreed budget yet") |
| J10-5 | "Something is broken" rows show figures in normal type | FIXED (figures muted) |
| J10-6 | Who may press "Use as provisional goal" | FIXED (only after the account lead agrees) |
| J10-7 | Search terms report path missing on the negative card | FIXED |
| J10-8 | "Effect too small to measure … final reading": worked, failed or unknown? "104 weeks" | FIXED (plain: we cannot tell; change stays; "more than a year") |
| J10-9 | Card text vs table: 7 vs 6 orders; "5 or more" vs "cautiously 4.5"; 5.4 vs 5% | FIXED (period named; same figure; share to 0.1%) |
| J10-10 | "In motion", "?" button, "media plan", "nothing can be ranked", "30% worse", strength help, value footnote, terms in the hand-over message | FIXED (legend, visible "Keys", glossary, rewording, note that the message is for the website person) |
| J10-11 | Yellow banner vs broken items: which first | FIXED ("After the broken items: …") |
| J10-12 | BG: step 5 lacked "press the button"; undo assumed a complaint; "за всяко поръчка"; "с точка" for whole numbers; "под риск"; "нещото"; quote style; plural/singular mismatch; "Стойност" twice; untranslated table values | FIXED |
| J10-13 | How to send the hand-over message (channel) and "the same box" in step 7 | FIXED |
| J10-14 | Card "check first" vs step 1 ("two firsts") on the compound tracking card | FIXED (says it is a later step) |

## Security — 3 high, 5 medium, 9 low
| # | Sev | Finding | Status |
|---|---|---|---|
| S10-H1 | HIGH | Report draft: a name could close the round brackets the desk put around it and add agency-sounding sentences; names unclipped | FIXED (all brackets removed from names; names quoted and clipped in the report; test) |
| S10-H2 | HIGH | Identifier scrubber: one separator only, ASCII digits only — "(123) 456-7890", "AW/123456789", "G ABCDEF1234", 22-character tokens passed | FIXED (any short separator run; 10-digit runs; long letter+digit runs; only ASCII digits kept; tests) |
| S10-H3 | HIGH | `live --shape` printed answer keys as they were (account numbers, tokens) | FIXED (keys and probe descriptions sanitized; test) |
| S10-M1 | MED | accounts.csv: raw names, formulas, extra rows | FIXED (cleaned cells, formula prefixes removed, no newlines, no symlink writes) |
| S10-M2 | MED | One odd row stopped the morning for every account | FIXED (negative/absurd values clamped, bad dates and duplicate campaigns dropped, each account validated alone) |
| S10-M3 | MED | Characters split across chunks became U+FFFD | FIXED (stream decoded as text) |
| S10-M4 | MED | A shortened log warned once, then was accepted | FIXED (warning on every start until `--accept-shortened-log`; test) |
| S10-M5 | MED | Private folders and key not checked for owner and mode | FIXED (owner and mode enforced after tightening) |
| S10-L | low | write tools or extra arguments in the configuration; loose read-only check; no overall timeout; shared state file across data folders; symlink writes; cookie sent to every localhost port; learning rule 3 global; plan amounts uncapped | FIXED except: cookie across ports (browser limit, documented) and rule 3 scope (OPEN) |

## Designer — 6 high, 10 medium
| # | Sev | Finding | Status |
|---|---|---|---|
| D10-H1 | HIGH | With 10 items every list title collapses to 0 px | FIXED (browser check with 10 items) |
| D10-H2 | HIGH | Unnamed "()" button on opportunity cards | FIXED with J10-1 |
| D10-H3 | HIGH | Selected list item shows no focus change | FIXED |
| D10-H4 | HIGH | Focus can be hidden behind the sticky bars | FIXED (scroll padding) |
| D10-H5 | HIGH | Goal form loses typed values and focus on any error; error not linked; wrong "not saved" text | FIXED (typed values kept, error linked to the field, focus moved, goal-specific texts; browser check) |
| D10-H6 | HIGH | Goal form forces horizontal scroll at 200% zoom / 320 px | FIXED (browser check at 200%) |
| D10-M1..M10 | MED | skip link goes to Today; arrow keys work once; errors leak across items/pages; failed refusal closes reasons; names broken mid-word on Followed; client page heading levels and length; summary pushes list down; Clients legend before table; "Target" label does not follow the goal kind; wrong page language on the load-failure screen | FIXED: skip link, arrows, errors per item and cleared on navigation, failed refusal keeps reasons open, names not broken mid-word, h2 sections, compact stale line, legend collapsible (open by default), label follows goal kind, page language on failure. OPEN: client-page length (card before plan) |

## Statistician — 3 high, 7 medium
| # | Sev | Finding | Status |
|---|---|---|---|
| T10-H1 | HIGH | Report "better/worse than last month" false 8–24% (default) and up to 45% (harsh) when nothing changed | FIXED D30 (weekly units, dispersion floor, 5% two-sided t, waits for late results, sales value for shops): false claims 0% default, 0.6–1.7% harsh |
| T10-H2 | HIGH | "Why nothing is proposed" lists healthy campaigns as "points that way, could be chance" (36 of 60 better than goal) | FIXED D30 (listed only when the campaign's own figure is past its line) |
| T10-H3 | HIGH | Shop (ROAS) test too permissive: 3–8% per window at its null; small shops got 4 proposals from noise in 10 harsh seeds | FIXED D30 (compound-Poisson floor from the client's order values, Student t): 0 small-shop opportunity proposals from noise in 6 harsh seeds |
| T10-M1 | MED | Placebo "confirmed" 6–10% for large accounts in the harsh world | OPEN |
| T10-M2 | MED | Month forecast coverage 72–87% for large accounts in the harsh world | OPEN |
| T10-M3 | MED | Value ranges in harsh: 76% overall, terms 55%; one harmful term | OPEN |
| T10-M4 | MED | Budget raises lose money below ~45% efficiency of extra clicks; nothing learns it | OPEN |
| T10-M5 | MED | Measurement power: ~94% inconclusive; "effect too small" wording wrong (the measurement is imprecise) | OPEN |
| T10-M6 | MED | Client "off course" 12–27% for accounts exactly at goal in harsh; ROAS ranges ignore order-value spread | OPEN |
| T10-M7 | MED | Harness partly circular (bid response, break-even valuation, perfect GA4 witness, no client-wide shocks) | OPEN |
