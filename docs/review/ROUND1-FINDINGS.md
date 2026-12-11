# Round 1 — independent reviewers' findings (fresh-context agents, 2026-12-11)

Each reviewer saw only the artefact and the criteria. Status column is ours.

## Scores this round
| Reviewer | Measure | Result | Target |
|---|---|---|---|
| Senior PPC | precision on a blind sample of 48 proposals | **77% (37/48)** | ≥ 90% |
| Junior PPC | screens explained with doubt / unexplained terms / tasks not completed unaided | **4 / 27 / 4 of 5** | 0 / 0 / 0 |
| Product designer | layout totals (max 35) | A 30 · B 27 · E 23 · C 22 · D 17 | — |
| Statistician | false alarms, stock quiet accounts | 0.06 per 20 account-months (30 seeds) | ≤ 1 |
| Statistician | false alarms under harsher, more realistic noise | up to **1.22** per 20 | ≤ 1 |
| Statistician | value range covers truth (20 seeds) | **82%** | 85–95% |
| Security | rules not broken | no injected text executed; no network or write path; bounds hold in `setParam` | 0 failures |
| Security | open findings | 2 high, 6 medium | 0 high/medium |

## Open HIGH findings
| # | From | Finding | Planned fix |
|---|---|---|---|
| P-H1 | PPC | "Over goal" always answers "cut budget by a third"; one blended goal applied to brand/generic/competitor alike; €2/day budgets | Diagnose first (tracking, search terms), propose a bid target or pause by size of gap; never below a floor; per-campaign-type expectation |
| P-H2 | PPC | Disapproved-ad card says "almost stopped" when 40–50% still serves; value assumes whole campaign | State "impressions down X%"; scale value to lost share; fuller destination checklist |
| P-H3 | PPC | Tracking outages surface late (silent ones day 9–47); recipe ignores data exclusion and long outages | Use GA4 witness and own arrival curve to fire sooner; recipe branch by outage length |
| S-H1 | Stats | "Confirmed" verdict confirms that spend fell, not that value rose (76% of harmful random cuts "confirmed") | Confirm only when net lower bound > 0; else "applied, effect not measurable yet" |
| S-H2 | Stats | Before-window overlaps the selection window → regression to the mean biases measured effects | Baseline outside the selection window; add placebo test |
| S-H3 | Stats | ROAS tests treat order value as known, even from one order | Bootstrap / compound test; client-level order value; ≥ 10 orders |
| S-H4 | Stats | Small accounts: overspend check bypasses multiplicity and fires from noise; no minimum conversions on over-goal check | Exact count test with persistence; suppress non-binding budgets; small-account metric in replay |
| Sec-H1 | Security | Parameters can be changed outside `setParam` with no log entry | Private params, `param_changed` event, frozen definitions, re-validation each run |
| Sec-H2 | Security | Prototype decisions live in browser storage, can be erased or forged; no persistence yet | Server-side append-only store; validated events; decisions through `Desk.decide` only |
| J-1 | Junior | Rejected-ad and tracking recipes cannot be finished by a junior (who to tell, what to write, which row) | Name the row; give a ready message to forward; say when to stop and hand over |
| J-2 | Junior | "Worth €70" vs "saves €82"; BG "Струва" reads as "costs"; negative euros in results; verdict vs range | One money line per card, direction in words |
| D-1 | Design | Card too long, decision buttons far below the fold | Sticky action bar; collapse secondary sections |

## Open MEDIUM findings (summary)
PPC: exact-only negatives; "saves" wording under automated bidding; pacing forecast mixes pre/post days; status label names. Stats: coverage metric definition; repeated looks across days; tracking 0.5 factor; outage days contaminate windows; term null. Security: hostile text inside imperative sentences (bidi, quotes); URL/storage values can blank the page; id collisions; event validation; track-record count; build scripts could ship non-synthetic data. Design: one highlight with two meanings; clients table density; followed table lacks dates; selected vs focused look alike; Cyrillic keyboard shortcuts; targets under 44 pt. Junior: 27 unexplained items listed in the report (decimal results, formula column, date inconsistencies, "shared" budget, provisional goal).

## Simulator realism gaps named by the statistician
1. Noise matches the engine's own model (no week-to-week conversion-rate variation, no trends or promotions).
2. Quiet accounts sit far inside every null; planted cases are very large.
3. Budget response, valuation and lag tables are shared with the engine.

# Rounds 2 and 3 — fresh reviewers each time

| Reviewer | Round 2 | Round 3 | Target |
|---|---|---|---|
| Senior PPC — precision | 77% (36/47): bid target at goal refused 5/5; removed tracking re-enabled without asking; one raise over plan; one buying-intent negative | **88% (38/43)**: desk undid its own raise; two cards on one campaign; site-silent case mis-headlined; 47-day outage needs the lead | ≥ 90% |
| Junior — unsure screens / unexplained / tasks not unaided | 2 / 16 / 3 (none failed) | **2 / 7 / 2** (none failed) | 0 / 0 / 0, twice |
| Designer | 3 high (200% zoom, dark increased contrast, button border 2.63:1), 8 medium | not re-run | 0 high/medium |
| Security | 0 high, 6 medium (quote break-out in recipes, store wiring, server crash, cleaning order, stored events, raw decisions only) | not re-run | 0 high/medium |
| Statistician | report not received (interrupted by the request limit) | — | 0 high/medium |

All round-2 and round-3 findings marked high or as the cause of a refusal have a fix in the
code (D14–D17); none of those fixes has yet been confirmed by a fresh reviewer.
