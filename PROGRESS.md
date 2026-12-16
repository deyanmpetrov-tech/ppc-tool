# Progress

## Round 44 — first run on real accounts (2026-12-16)

**State:** the desk reads real accounts on the owner's Mac through the Claude Desktop extension
"Google Ads · GA4 · Tag Manager (local)" and shows them. No client data is recorded here: accounts are
named only by their place in the run (A–D), figures stay on the Mac.

What was run (all read-only; the extension's three Tag Manager write tools are not on the allow-list):
- Probe: 26 tools (3 Google Ads, 10 GA4, 13 Tag Manager, of which 3 write). Answer shapes checked with
  values replaced by their types.
- `npm run live`: the manager account found by itself; 9 enabled client accounts, 4 read (euro, spend in
  the last 30 days), 5 skipped (no spend), 0 failed. GA4 linked by itself for 3 of 4; the fourth property
  returned no days. Change history read after the fix below. Money in micros and daily budgets agree
  (spend per day close to the daily budget); all accounts in euro; the run day itself is left out.

Found on the real run and fixed, each with a test that fails on the previous code:

| Found | Fix |
|---|---|
| Collector could call only one tool name and needed the manager number written down | fixed read allow-list in code; `managerId: "auto"`; GA4 `autoLink` (D61) |
| No account had change history: `CONVERSION_ACTION` is not a `change_event` type and the API refused the whole question | filter without it; conversion-action changes stay unknown (open) |
| Launcher skipped the extension id without `--base` | argument parsing fixed |
| Probe scrubbed 11 of 26 tool names | names shown as they are when they cannot hold a number |
| An account with Google's default value of 1 per result, and one with value only months ago, were taken for shops | shop = sales value in the last 30 days, not equal to the result count |
| A provisional ROAS goal of 0 stopped the engine (D62, engine) | such a shop gets a cost-per-result goal |
| One account spends with no enabled primary conversion action and has counted nothing in 12 weeks; no check saw it (D62, engine) | new broken check `tracking_missing` with an EN/BG card |
| The new card named a "Not now" button that does not exist | names the real button and reason |

On the desk after the fixes: 1 card ("nothing is set up to count results", account A). B, C and D get no
performance proposals until their goals are confirmed (no `plan.csv` yet); their provisional goals are
now valid cost-per-result goals. A dry run in memory with those provisional goals gave one opportunity
(a target for an expensive campaign in B); not shown on the desk because the goal is not confirmed.

Simulator, 10 seeds, before and after this round: identical (default €2,398 a month, recall broken 96%,
quiet alarms 0, range coverage 95%; harsh €1,951, 91%, 0.69, 96%). The new check never fires on simulated
accounts. Tests: 138, typecheck clean; 10 seeds green on the final commit (run with `--testTimeout=120000`
while the machine's load average was 90–145, when the slow simulator tests timed out at the default 5 s
with or without this round's change); `npm test` green at the default timeout once the load fell.
Browser checks (`npm run tasks`) not run: Playwright is not installed on this Mac.

**Next:**
- The owner writes `plan.csv` (goals and monthly budgets) for A–D so that performance checks and the
  budget checks can run.
- Senior PPC and designer review of the new card; add it to the browser checks.
- Open: conversion-action changes are not in Google Ads change history; currencies other than euro are
  skipped; GA4 key events are 0 or near 0 in two properties, so the second witness is weak there.

---

## Rounds 32–43 — designer follow-up; saving simplified; stopped by the owner (2026-12-16)

**State:** work stopped by the owner after designer round 43 (D60). Stopping rule not formally met
(see SCORECARD.md).

- Rounds 32–39: the designer's findings concentrated on saving (slow answers, Back, double or missing
  announcements); most high findings came from the previous round's fix.
- Round 39: the owner chose to simplify (D59). One saving path for decisions, goals and settings.
- Rounds 40–43: high findings 0, 2, 1, 2, each a rarer edge case; all high and medium fixed.
- Notable fixes with tests: decisions survive a restart with their press id (round 31), a goal correction
  keeps hidden fields (37), undone earlier-day items return to Today (41), the stored goal is always shown
  and a failed recompute is said so (42–43), a pasted start link is taken (43).

Safety: 123 tests, 28 browser checks, 10 seeds green on 7cd9e1e. Replay numbers unchanged (no engine change).

---

## Round 31 — final round; final documents (2026-12-15)

**State:** work stopped at the owner's request after a final round with the designer and the senior PPC.
The stopping rule is not formally met (see SCORECARD.md, "Current numbers"). Junior reviews closed by the
owner (D57); campaign drafts and the real-data test deferred by the owner.

| Reviewer (round 31) | Result | After the fixes of this round |
|---|---|---|
| Senior PPC | **37 of 37 (100%)**, LOW only | — |
| Designer | 2 high, 7 medium, 4 low | both high and 3 medium fixed; not re-judged |

The designer found that decisions made from the page were set aside after a restart (my round-29 change);
fixed with a restart test that fails on the previous code.

Replay unchanged since round 14: €2,071 a month (harsh €1,525), recall 95% (harsh 88%), quiet alarms 0
(harsh 0.46), range coverage 90% (harsh 93%), harmful 0. Safety: 120 tests, 25 browser checks green.

Final documents: `docs/SUMMARY.bg.md`, user guides BG + EN updated, SCORECARD final numbers.

---

## Round 30 — skip link repaired; GA4 source step names no cause (2026-12-15)

**State:** in the review loop. Stopping rule NOT met: junior 1 unsure / 1 unexplained (round 29 was clean);
designer 1 high (fixed, not re-judged).

| Reviewer (round 30) | Result | After the fixes of this round |
|---|---|---|
| Junior | 1 unsure / 1 unexplained / 5 of 5 unaided | 5 of 7 fixed |
| Senior PPC | 35 of 37 (94.6%), 0 high, 2 medium | both fixed |
| Designer | 1 high, 5 medium, 4 low | high and 4 medium fixed |

Safety: 119 tests, 25 browser checks green. 10 seeds on b3758c9 running.

**Next:** 10 seeds; round 31.

---

## Round 29 — the junior is clean again; saving made race-free (2026-12-15)

**State:** in the review loop. Stopping rule NOT met: one clean junior round (needs two in a row);
designer 2 high (fixed, not re-judged).

| Reviewer (round 29) | Result | After the fixes of this round |
|---|---|---|
| Junior | **0 unsure / 0 unexplained / 5 of 5 unaided** | 1 BG wording fixed; rest left on purpose |
| Senior PPC | 35 of 37 (94.6%), 0 high, 2 medium | both fixed |
| Designer | 2 high, 7 medium, 6 low | both high, 2 medium, 1 low fixed (D55) |

Safety: 119 tests, 24 browser checks green. 10 seeds green on b512c13.

**Next:** 10 seeds; round 30 — the junior's second clean round would meet that part of the stopping rule.

---

## Round 28 — saving made honest; budget and target wording (2026-12-15)

**State:** in the review loop. Stopping rule NOT met: junior 1 unsure screen; designer 2 high (fixed, not
re-judged). Precision 94.6% (five of the last six rounds ≥ 90%).

| Reviewer (round 28) | Result | After the fixes of this round |
|---|---|---|
| Senior PPC | 35 of 37 (94.6%), 0 high, 2 medium | both fixed |
| Junior | 1 unsure / 0 unexplained / 5 of 5 unaided | 4 of 7 fixed |
| Designer | 2 high, 8 medium, 5 low | both high and 4 medium fixed (D54) |

Safety: 118 tests, 24 browser checks green. 10 seeds green on b3a6465.

**Next:** 10 seeds; round 29.

---

## Round 27 — two highs from my own timeout, fixed with read-back (2026-12-15)

**State:** in the review loop. Stopping rule NOT met: junior 2 unsure screens; designer 2 high (fixed,
not re-judged). Senior PPC not run this round (37 of 37 in round 26; cards barely changed).

| Reviewer (round 27) | Result | After the fixes of this round |
|---|---|---|
| Junior | 2 unsure / 0 unexplained / 5 of 5 unaided | all 6 fixed |
| Designer | 2 high, 7 medium, 5 low | both high and 4 medium fixed (D53) |

Safety: 117 tests, 24 browser checks green.

**Next:** 10 seeds; round 28 with junior, designer and senior PPC (cards now say "account lead" in full).

---

## Round 26 — senior PPC signs 37 of 37 (2026-12-15)

**State:** in the review loop. Stopping rule NOT met: the junior had 1 unsure screen (a rule of mine about
budget steps hid a needed message). Precision ≥ 90% four rounds running (100% this round); designer 0 high
two rounds running.

| Reviewer (round 26) | Result | After the fixes of this round |
|---|---|---|
| Senior PPC | **37 of 37 (100%)**, LOW only | 1 LOW fixed |
| Junior | 1 unsure / 0 unexplained / 5 of 5 unaided | 4 of 7 fixed (D52) |
| Designer | **0 high**, 5 medium, 7 low | 2 medium fixed, 2 partly |

Safety: 117 tests, 23 browser checks green.

**Next:** 10 seeds on this commit; round 27 with junior and designer.

---

## Round 25 — designer without high findings; precision above 90% a third time (2026-12-15)

**State:** in the review loop. Stopping rule NOT met: the junior had 1 unsure screen (order of the extra
lines on Today). Precision 94.6% three rounds running; designer 0 high.

| Reviewer (round 25) | Result | After the fixes of this round |
|---|---|---|
| Senior PPC | **35 of 37 (94.6%)**, 0 high, 2 medium | both fixed (D51) |
| Junior | 1 unsure / 0 unexplained / 5 of 5 unaided | 8 of 9 fixed |
| Designer | **0 high**, 7 medium, 6 low | 5 medium fixed |

Safety: 117 tests, 23 browser checks green. 10 seeds green on 02981a0.

**Next:** 10 seeds on this commit; round 26 with junior, designer and senior PPC.

---

## Round 24 — precision above 90% for the second round in a row (2026-12-15)

**State:** in the review loop. Stopping rule NOT met: the junior had 1 unsure screen again (the same stuck
step counted twice on Today); the designer found 1 high (fixed, not re-judged).

| Reviewer (round 24) | Result | After the fixes of this round |
|---|---|---|
| Senior PPC | **35 of 37 (94.6%)**, 0 high, 2 medium | both medium fixed (D50) |
| Junior | 1 unsure / 0 unexplained / 5 of 5 unaided | 6 of 7 fixed |
| Designer | 1 high, 7 medium, 8 low | high and 5 medium fixed, 2 partly |

Safety: 117 tests, 22 browser checks green. 10 seeds on a2fd06f: see the next round.

**Next:** 10 seeds on this commit; round 25 with junior and designer (and the senior PPC on the changed
counting-card wording).

---

## Round 23 — precision 94.6%; two designer highs fixed (2026-12-15)

**State:** in the review loop. Stopping rule NOT met: the junior had 1 unsure screen (needs two clean
rounds in a row; round 22 was clean); designer had 2 high findings (fixed, not re-judged).
Campaign drafts deferred by the owner (D46).

| Reviewer (round 23) | Result | After the fixes of this round |
|---|---|---|
| Senior PPC | **35 of 37 (94.6%)**, 0 high, 2 medium | both medium fixed |
| Junior | 1 unsure / 0 unexplained / 5 of 5 unaided | 6 of 7 fixed |
| Designer | 2 high, 8 medium, 6 low | both high and 7 of 8 medium fixed (D49) |

Engine change: a fifth course state "Better, not yet certain"; expired budget steps close on their own.
Safety: 117 tests, 22 browser checks green. 10 seeds green on fa92d11.

**Next:** 10 seeds on this commit; round 24 with senior PPC, junior and designer.

---

## Round 22 — the junior's first clean round; budget wording fixed (2026-12-15)

**State:** in the review loop. Stopping rule NOT met: precision 75.7% this round (fixes not re-judged);
the junior needs a second consecutive clean round. Campaign drafts deferred by the owner (D46).

| Reviewer (round 22) | Result | After the fixes of this round |
|---|---|---|
| Junior | **0 unsure / 0 unexplained / 5 of 5 unaided** (first clean round) | 10 of 12 fixed |
| Senior PPC | 28 of 37 (75.7%); 1 high, 3 medium | high and all medium fixed (D48) |
| Designer | 0 high, 7 medium, 6 low | 6 of 7 medium fixed (D22-5 long steps open) |

Scores unchanged (no engine change). Safety: 116 tests, 21 browser checks green. 10 seeds green on
ddeb6b5.

**Next:** 10 seeds on this commit; round 23 with senior PPC, junior and designer.

---

## Round 21 — a hidden-steps regression caught by two reviewers; browser check added (2026-12-15)

**State:** in the review loop. Stopping rule NOT met: precision 86.5% this round (fixes not re-judged);
the junior was blocked by the regression (5 / 0 / 2). Campaign drafts deferred by the owner (D46).

- A round-20 comment written mid-expression hid the numbered steps on every card; unit and browser
  tests stayed green. Fixed, and a browser check now requires steps on every open and decided card;
  it was run against the broken commit and fails there (D47).
- Senior PPC 32/37: three medium findings, all on wording added in rounds 19–20 (brand budget fallback,
  closing rules when the site counter is silent, refusal reasons on broken cards) — all fixed.

Scores unchanged. Safety: 116 tests, 21 browser checks green. 10 seeds green on ad0bb61; run on
ddeb6b5 pending.

**Next:** 10 seeds; a fresh round of senior PPC, junior and designer on ddeb6b5.

---

## Round 20 — the senior PPC catches two risks in the new counting steps (2026-12-15)

**State:** in the review loop. Stopping rule NOT met: precision this round 89.2% (< 90%; fixes not
re-judged); junior 0 / 1 / 1. Campaign drafts deferred by the owner (D46).

| Reviewer (round 20) | Result | After the fixes of this round |
|---|---|---|
| Senior PPC | 33 of 37 (89.2%); all 4 refusals on the counting cards changed in rounds 17–19 | both high and both medium fixed (D45) |
| Junior | 0 unsure / 1 unexplained / 1 of 5 not unaided (Tag Assistant without clicks) | 7 of 12 fixed |
| Designer | 0 high, 5 medium, 8 low | 4 medium fixed, 1 partly |

Lesson: every wording change on the counting cards in the last rounds created a new risk for the next
reviewer to find. The counting card is now checked by the senior PPC in every round it changes.

Scores unchanged. Safety: 116 tests, 20 browser checks green. 10 seeds green on d92dcb0 and ad0bb61.

---

## Round 19 — no unexplained term at last; a test that could never pass found and fixed (2026-12-15)

**State:** in the review loop. Stopping rule NOT met: junior 0 / 0 / 1 (the stuck task exposed a real
error); it must be 0 / 0 / 0 in two consecutive rounds. Campaign drafts not built (asked).

| Reviewer (round 19) | Result | After the fixes of this round |
|---|---|---|
| Junior | **0 unsure / 0 unexplained** / 1 of 5 not unaided | all 13 fixed (D44) |
| Designer | 1 high (approved steps folded as "already decided"), 5 medium, 5 low | high, 3 medium, 2 low fixed |

- Glossary terms are found in inflected forms (D43), which ended the "one term per round" pattern.
- The counting test now checks in Tag Assistant that the conversion tag fires; a test sent without
  an ad click never appears as a Google Ads conversion (D44).

Scores unchanged. Safety: 116 tests, 20 browser checks green. 10 seeds green on da0e6e9 and d92dcb0.

---

## Round 18 — junior unaided for the third round; one inflected term left (2026-12-15)

**State:** in the review loop. Stopping rule NOT met: junior 0 / 1 / 0 three rounds in a row (an
inflected or English term each time); it must be 0 / 0 / 0 twice. Campaign drafts not built (asked).

| Reviewer (round 18) | Result | After the fixes of this round |
|---|---|---|
| Junior | 0 unsure / 1 unexplained (BG definite form "закъснелите") / 0 of 5 not unaided | 13 of 14 fixed |
| Designer | 0 high, 5 medium, 7 low; contrast and focus AA | all medium, 5 of 7 low fixed |

Scores unchanged (no engine change apart from carrying the search into a reason). Safety: 114 tests,
20 browser checks green. 10 seeds green on 6a9a621 and da0e6e9.

---

## Round 17 — junior unaided again; a lost hand-over recipient found and fixed (2026-12-15)

**State:** in the review loop. Stopping rule NOT met: junior 0 / 1 / 0 twice; it must be 0 / 0 / 0 twice.
Campaign drafts are not built (asked the owner, no answer yet).

| Reviewer (round 17) | Result | After the fixes of this round |
|---|---|---|
| Junior | 0 unsure / 1 unexplained (the English formula column) / 0 of 5 not unaided | all 10 fixed |
| Designer | 1 high (my round-16 split lost the "Send to" recipient), 5 medium, 7 low | high and 4 medium fixed with a test (D42); 2 low open |

Scores unchanged (no engine change). Safety: 114 tests, 20 browser checks green. 10 seeds green on
the round-16 and round-17 commits.

**Next:** 10 seeds; round 18 junior and designer; campaign drafts once the owner decides.

---

## Round 16 — junior completes every task unaided; GA4 for real accounts (2026-12-15)

**State:** in the review loop. Stopping rule NOT met: the junior must be 0 / 0 / 0 in two consecutive
rounds (now 0 / 1 / 0 — one unexplained term, fixed); campaign drafts are not built. Real data
postponed by the owner; the owner will connect it through local MCP servers later.

| Reviewer (round 16) | Result | After the fixes of this round |
|---|---|---|
| Junior | **0 unsure / 1 unexplained / 0 of 5 not unaided** (round 15: 0 / 1 / 1) | 11 of 12 fixed (D41); open: name of the lead per client (needs the owner's list) |
| Designer | 0 high, 5 medium, 6 low; contrast and focus AA | all fixed (D41) |

**Also this round**
- GA4 for real accounts through its own local MCP server, optional and read-only (D40); `npm run live`
  run end to end against the stand-in Ads server.
- A practice day that shows the "Counting? Check" box, with a screenshot.

**Scores** unchanged from round 15 (no engine change): value €2,071 / €1,525 a month; recall broken
95% / 88%; false alarms 0 / 0.46 per 20 quiet account-months; value range covers truth 90% / 93%;
harmful 0 / 0; PPC precision 100% twice. Safety: 113 tests, 20 browser checks green. 10 seeds green on 10e3261.

**Next**
1. 10 seeds on this commit; a fresh junior and designer round (the second clean junior round).
2. Campaign drafts for manual upload (asked the owner; no answer yet).

---

## Round 15 — four fresh reviewers: PPC 100% twice, junior 0 / 1 / 1, no high finding anywhere (2026-12-15)

**State:** in the review loop. Stopping rule NOT met: the junior must be 0 / 0 / 0 in two consecutive
rounds (now 0 / 1 / 1); campaign drafts are not built. Real data postponed by the owner.

**Reviews of round 15** (commit e28ff2c) — `docs/review/ROUND15-FINDINGS.md`.

| Reviewer | Result | After the fixes of this round |
|---|---|---|
| Senior PPC | **100% (37/37)** for the second round in a row; only low findings | 4 of 12 low fixed |
| Junior | **0 unsure / 1 unexplained / 1 of 5 not unaided** (round 14: 1 / 3 / 2) | 12 of 18 fixed; the stuck task needs a practice day that shows "Counting? Check" |
| Designer | 0 high, 6 medium, 6 low; contrast AA in both themes | all fixed (D39) |
| Security | 0 high, 3 medium, 3 low | all fixed with tests (D39) |

**Main changes**
- A budget change with a missing old amount is never read as "raised from €0" (it could have produced
  "set €1 a day"); Google tag and Merchant ids are removed; the fail-closed check compares content.
- Single-key decisions are off until switched on; one status per client in all views; decided items
  lose "fix first"; a measured budget fix reads "Back within the budget then".

**Scores now** (replay = 6 seeds × 20 synthetic accounts × 180 days) — unchanged from round 14:
value €2,071 / €1,525 a month; recall broken 95% / 88%; false alarms 0 / 0.46 per 20 quiet
account-months; value range covers truth 90% / 93%; harmful 0 / 0. Safety: 111 tests and 20 browser
checks green. Suites under 10 seeds: 10 of 10 green on e28ff2c; run on a68fc20 pending.

**Next**
1. A practice day (or a screenshot) that shows the "Counting? Check" box, then a fresh junior and
   designer round; the junior must be clean twice.
2. Campaign drafts for manual upload; real data when the owner is ready.

---

## Round 14 — junior and designer again; harmful proposals 0 in both worlds (2026-12-15)

**State:** in the review loop. Stopping rule NOT met: the junior is not yet clean (1 / 3 / 2; must be
0 / 0 / 0 in two consecutive rounds); campaign drafts are not built. Real data postponed by the owner.

**Reviews of round 14** (screens of commit 026713e) — `docs/review/ROUND14-FINDINGS.md`.

| Reviewer | Result | After the fixes of this round |
|---|---|---|
| Junior | 1 unsure / 3 unexplained / 2 of 5 not unaided (round 13: 2 / 7 / 3) | 16 of 17 fixed (D38) |
| Designer | 0 high, 6 medium, 9 low; contrast passes AA in both themes | all 6 medium, 6 of 9 low fixed (D38) |

**Main changes**
- Search terms must be clearly worse than 0.6× the usual rate (was 0.7×): the one harmful proposal
  in the harsh world is gone and the harsh value range now covers the truth 93% (D37). Cost: −3% value.
- An overspent month is always surfaced with its figures; a budget fix is judged as its card says.
- "Next decision →" after each decision; one line when a campaign's numbers point both ways.
- Guide: the "Counting? Check" mark, the over-plan note, and when results are read.

**Scores now** (replay = 6 seeds × 20 synthetic accounts × 180 days)

| Scorecard item | Default world | Harsh world | Target | Status |
|---|---|---|---|---|
| 1 Decision value | €2,071 / month | €1,525 / month | maximise | −3% (deliberate, D37); under 5% change for three rounds |
| 2 Precision — PPC reviewer | 100% (37/37) in round 13 | — | ≥ 90% | met (changes since then not re-judged) |
| 3 Recall, broken | 95% (71/75) | 88% (66/75) | ≥ 90% | met in default only |
| 4 False alarms, quiet accounts | 0 | 0.46 per 20 (10 in 434) | ≤ 1 per 20 | met |
| 4 Value range covers truth | 90% (9/10) | 93% (14/15) | 85–95% | **met in both** |
| 4 Measured range covers truth | 100% (9/9) | 86% (12/14) | 85–95% | met in harsh; budget fixes are now judged as facts, so fewer are measured in money |
| 4 Harmful opportunity proposals | 0 | 0 | 0 | **met in both** |
| 5 Safety | 109 tests, 20 browser checks green | — | 0 open high/medium | met |
| 7 Newcomer clarity | 1 / 3 / 2 | — | 0 / 0 / 0 twice | **not met** |
| Suites under 10 seeds | 10 of 10 green (109 tests, commit e28ff2c) | — | 10 of 10 | met |

**Next**
1. 10 seeds on this commit; fresh junior and designer (the junior must be clean twice), then a
   fresh senior PPC and security pass on the changed cards and code.
2. Campaign drafts for manual upload; real data when the owner is ready.

---

## Round 13 — four fresh reviews; precision 100%; every high and medium finding closed (2026-12-15)

**State:** in the review loop. Stopping rule NOT met: the junior is not clean (needs 0 / 0 / 0 in two
consecutive rounds), campaign drafts are not built. Real data postponed by the owner.

**Reviews of round 13** — `docs/review/ROUND13-FINDINGS.md`.

| Reviewer | Result | After the fixes of this round |
|---|---|---|
| Senior PPC (commit 9962fd3) | **100% (37/37)**, up from 89.2%; no high | all 4 medium and 4 of 7 low fixed (D35) |
| Security (commit 9962fd3) | 2 high, 1 medium, 5 low | all fixed with tests (D35) |
| Junior (screens of e1e322a) | 2 unsure / 7 unexplained / 3 of 5 not unaided (round 12: 3 / 4 / 1) | 19 of 20 fixed (D36) |
| Designer (screens of e1e322a) | 1 high, 5 medium, 6 low; contrast passes AA in both themes | all high and medium, 5 of 6 low fixed (D36) |

**Main changes**
- Tracking on small accounts: site results weighted by how much has normally arrived, not halved:
  a card after a median 17 days instead of 27; false alarms unchanged (D35).
- Cleaning never assembles an identifier by deleting a character; the desk answers only at
  127.0.0.1; the MCP program gets only the variables it needs (D35).
- Cards: exclusive branches with one ending; undo and read date always visible; whole-account
  month figures explained; the target card never switches strategy; terms explained (D36).
- A test claimed an order (watch line before card) that the replay did not guarantee: 3 of 10
  seeds failed on round 12. The watch line now counts only as an early sign.

**Scores now** (replay = 6 seeds × 20 synthetic accounts × 180 days)

| Scorecard item | Default world | Harsh world | Target | Status |
|---|---|---|---|---|
| 1 Decision value | €2,138 / month | €1,580 / month | maximise | +0.2% and +0.8%: under 5% for two rounds |
| 2 Precision — PPC reviewer | 100% (37/37) | — | ≥ 90% | **met** (fixes since then not re-judged) |
| 3 Recall, broken | 95% (71/75) | 88% (66/75) | ≥ 90% | met in default only |
| 4 False alarms, quiet accounts | 0 | 0.55 per 20 (12 in 434) | ≤ 1 per 20 | met |
| 4 Value range covers truth | 92% (12/13) | 84% (16/19) | 85–95% | 1 point short in harsh |
| 4 Measured range covers truth | 97% (28/29) | 94% (34/36) | 85–95% | met in harsh; slightly wide in default |
| 4 Harmful opportunity proposals | 0 | 1 | 0 | **not met in harsh** |
| 5 Safety | 109 tests, 19 browser checks green | — | 0 open high/medium | met; fixes not re-reviewed |
| 7 Newcomer clarity | 2 / 7 / 3 | — | 0 / 0 / 0 twice | **not met** |
| Suites under 10 seeds | 10 of 10 green (109 tests, commits e1e322a and c52bff7) | — | 10 of 10 | met |

**Next**
1. Fresh junior and designer reviews (the junior must be clean twice).
2. The one harmful proposal in harsh; harsh value coverage (84%).
3. Campaign drafts for manual upload; real data when the owner is ready.

---

## Round 12 — four fresh reviews folded in; every high finding closed (2026-12-12)

**State:** in the review loop. Stopping rule NOT met (precision 89.2% < 90%; fixes not re-judged;
junior not clean twice). Real data postponed by the owner.

**Reviews of round 12** — `docs/review/ROUND12-FINDINGS.md`.

| Reviewer | Result | After the fixes of this round |
|---|---|---|
| Senior PPC | **89.2% (33/37)**, up from 54%; negatives 5/5, ads 14/14, tracking 6/8, overspend 8/9, target 0/1 | both high and all 7 medium fixed (D32, D34); not re-judged |
| Junior | 3 unsure / 4 unexplained / 1 of 5 not unaided (round 11: 3 / 11 / 2) | all 8 findings fixed |
| Designer | 3 high, 5 medium | all high, 4 of 5 medium fixed (summary height partly) |
| Security | 2 high, 4 medium, 8 low | all high and medium fixed with tests (D33); 3 low open |

**Main changes**
- Small accounts: a silence that is unusual (below 1%) but not yet certain shows a **watch line**
  with a ten-minute test, never a card (D34). First sign after a median 16 days instead of 28;
  0.55–0.77 watch lines per 20 healthy account-months.
- Broken items ranked by € at stake per month; a returning fault names the earlier fix date.
- Access key moved from a cookie to the link fragment, sent as a header (D33); the real-data
  collector only calls tools whose names say they read; broader identifier shapes are removed.

**Scores now** (replay = 6 seeds × 20 synthetic accounts × 180 days)

| Scorecard item | Default world | Harsh world | Target | Status |
|---|---|---|---|---|
| 1 Decision value | €2,133 / month | €1,568 / month (round 11, not re-run) | maximise | flat (0%) for two rounds |
| 2 Precision — PPC reviewer | 89.2% (33/37) | — | ≥ 90% | **not met** (fixes not re-judged) |
| 3 Recall, broken | 95% (71/75) | 88% | ≥ 90% | met in default only |
| 4 False alarms, quiet accounts | 0 | 0.55 per 20 | ≤ 1 per 20 | met |
| 4 Value range covers truth | 92% (12/13) | 84% | 85–95% | 1 point short in harsh |
| 4 Harmful opportunity proposals | 0 | 1 | 0 | **not met in harsh** |
| 5 Safety | 105 tests, 19 browser checks green | — | 0 open high/medium | round-12 fixes not re-reviewed |
| 7 Newcomer clarity | 3 / 4 / 1 | — | 0 / 0 / 0 twice | **not met** |
| Suites under 10 seeds | 10 of 10 green (104 tests, before D34) | — | 10 of 10 | met; re-run after D34 pending |

**Next**
1. Fresh senior PPC, junior, designer and security reviews of this commit.
2. Statistics: the one harmful proposal in the harsh world; value coverage in harsh (84%).
3. 10 seeds on the D34 commit.
4. Campaign drafts; real data when the owner is ready.

---

## Round 11 — PPC and junior re-reviewed; statistics mediums (2026-12-12)

**State:** in the review loop. Stopping rule NOT met. Real data postponed by the owner.

**Reviews of round 11 (commit 5548235)** — `docs/review/ROUND11-FINDINGS.md`.

| Reviewer | Result | After the fixes of this round |
|---|---|---|
| Senior PPC | **54% (20/37)**, down from 86.5%: own-name note on non-brand campaigns (8), "within budget" at 1–2% over (3), restoring a removed conversion action (3), site counter from noise (2), wrong month (1) | both high and 6 of 7 medium fixed (D31); not re-judged |
| Junior | 3 unsure / 11 unexplained / 2 of 5 not unaided (round 10: 3 / 15 / 1) | stops were mostly "ask the lead" with nobody to ask: a default is now stated on each; 8 of 9 findings fixed |

Lesson recorded: wording added to fix one reviewer's point (own-name note, tolerance on the
budget, "enable" path) caused most of the new refusals. Template texts now come from facts.

**Statistics changes this round (measured):** placebo "worked" on large harsh accounts 3.7% →
1.6%; month forecast coverage of results on large harsh accounts 72–87% → 93%; search-term value
ranges widened by demand swing (harsh value coverage 53% → 84%); client status allows for weekly
swings and order-value spread; first budget raise 15% instead of 30%.

**Scores now** (replay = 6 seeds × 20 synthetic accounts × 180 days)

| Scorecard item | Default world | Harsh world | Target | Status |
|---|---|---|---|---|
| 1 Decision value | €2,133 / month | €1,568 / month | maximise | flat vs round 10 (−0.2%) |
| 2 Precision — PPC reviewer | 54% (20/37) on the round-10 commit | — | ≥ 90% | **not met** |
| 3 Recall, broken | 95% (71/75) | 88% (66/75) | ≥ 90% | met in default only |
| 4 False alarms, quiet accounts | 0 | 0.55 per 20 (12 in 434) | ≤ 1 per 20 | met |
| 4 Value range covers truth | 92% (12/13) | 84% (16/19) | 85–95% | met in default; 1 point short in harsh |
| 4 Measured range covers truth | 97% (28/29) | 94% (33/35) | 85–95% | met in harsh; slightly wide in default |
| 4 Placebo "worked" | 0.5% (large) | 1.6% (large) | ≤ 5% | met |
| 4 Harmful opportunity proposals | 0 | 1 | 0 | **not met in harsh** |
| 5 Safety | 102 tests, 19 browser checks green | — | 0 open high/medium | round-10 fixes not re-reviewed |
| 7 Newcomer clarity | 3 / 11 / 2 | — | 0 / 0 / 0 twice | **not met** |
| Suites under 10 seeds | 10 of 10 green (102 tests each) | — | 10 of 10 | met |

**Next**
1. Fresh PPC and junior reviews of this commit (precision must recover above 90%).
2. Security and designer re-review of the round-10 fixes.
3. Remaining statistics: one harmful proposal in harsh, measurement power, shared formulas
   between simulator and engine; small accounts nearly silent on opportunities.
4. Real data when the owner is ready; campaign drafts.

---

## Round 10 — four fresh reviews folded in (2026-12-12)

**State:** in the review loop. Stopping rule NOT met. The owner postponed the test on real data;
the real-data collector stays tested on invented accounts only.

**Reviews of round 10 (commit 0f457be)** — `docs/review/ROUND10-FINDINGS.md`.

| Reviewer | Result | After the fixes of this round |
|---|---|---|
| Junior | 3 unsure screens / 15 unexplained / 1 of 5 tasks not unaided (best so far; round 7 was 2 / 30 / 3) | all 14 findings fixed; not re-judged |
| Security | 3 high, 5 medium, 9 low | all high and medium fixed with tests (D29); 2 low open |
| Designer | 6 high, 10 medium | all high fixed (browser checks); 9 of 10 medium fixed |
| Statistician | 3 high, 7 medium | all 3 high fixed and measured (D30); 7 medium open |

No senior PPC review this round.

**Scores now** (replay = 6 seeds × 20 synthetic accounts × 180 days)

| Scorecard item | Default world | Harsh world | Target | Status |
|---|---|---|---|---|
| 1 Decision value | €2,137 / month | €1,568 / month | maximise | −7% vs round 9, from stricter tests (D30) |
| 2 Precision — PPC reviewer | 86.5% (32/37) in round 9, fixes not re-judged | — | ≥ 90% | **not met** |
| 3 Recall, broken | 95% (71/75) | 88% (66/75); small accounts 87% | ≥ 90% | met in default only |
| 3 Recall, opportunities (all planted) | 18% (13/72); 62 of 63 misses with a stated reason | 24% | — | low by design; small accounts 1% |
| 4 False alarms, quiet accounts | 0 in 130 account-months (mixed run) | 0.60 per 20 (13 in 434) | ≤ 1 per 20 | met |
| 4 Value range covers truth | 92% (12/13) | 53% (10/19) | 85–95% | **not met in harsh** |
| 4 Measured range covers truth | 93% (27/29) | 94% (34/36) | 85–95% | met |
| 4 Report "better/worse" when nothing changed | 0% | 0.6–1.7% | rare | met (was 8–45%) |
| 4 Small accounts: proposals from noise | none seen | none in 6 harsh seeds (was 4 in 10) | 0 | met in these runs |
| 4 Harmful opportunity proposals | 0 | 1 | 0 | **not met in harsh** |
| 5 Safety | 101 tests and 19 browser checks green | — | 0 open high/medium | round-10 high and medium fixed; not re-reviewed |
| 7 Newcomer clarity | 3 / 15 / 1 | — | 0 / 0 / 0 twice | **not met** |
| Suites under 10 seeds | 10 of 10 green (102 tests each) | — | 10 of 10 | met |

**Open, in order of weight**
1. Fresh reviews of this round's fixes, PPC included (precision below 90% in round 9).
2. Statistics, harsh world: placebo on large accounts (6–10%), forecast coverage (72–87% large),
   value ranges per kind (terms 55%), budget raises below ~45% extra-click efficiency, client
   status for shops ignores order-value spread, measurement power; shared formulas between
   simulator and engine.
3. Real data: postponed by the owner.
4. Not built: campaign drafts for manual upload.

---

## Round 9 — checkpoint C, collector for real accounts, report draft, learning (2026-12-11)

**State:** in the review loop. Stopping rule NOT met. Built: daily monitoring with the full
approve → change → measure loop; planning (plan file, provisional goals, month forecast, goal
entry); client report draft; bounded learning with a settings page; a read-only collector for
real accounts. Not built: campaign drafts for manual upload; GA4 in the real collector.

**Checkpoint C (D26).** The owner chose: real data only on the owner's Mac; euro accounts with
spend in the last 30 days; the full read set; decisions and daily totals stored locally. The
owner then asked for a direct test on real data from this session. That needs the Mac attached
to the session; no folder was offered by the Mac when asked, so **the collector has been run
only against a stand-in MCP server with invented accounts, never against a live account.**

**Reviews of round 9 (commit 0032175).** Senior PPC: 32 of 37 signed (86.5%, below target), 2
high and 6 medium findings; 2 high and 4 medium fixed, 2 partly (D27). The security, designer
and statistician reviews of this round were stopped before reporting and have not been re-run.
The junior review was not started for this round. No fix since round 7 has been re-judged except
by that one PPC review. Details: `docs/review/ROUND7-FINDINGS.md`, `ROUND9-FINDINGS.md`.

**Scores now** (replay = 6 seeds × 20 synthetic accounts × 180 days, default world with weekly
variation 0.25; "harsh" = the noisier world)

| Scorecard item | Default world | Harsh world | Target | Status |
|---|---|---|---|---|
| 1 Decision value | €2,305 / month | €1,761 / month | maximise | −1% vs round 8; two consecutive rounds under 5% change |
| 2 Precision — independent PPC reviewer | 86.5% (32/37) on the round-8 commit; before: 77, 77, 88, 93, 93, 90.5% | — | ≥ 90% | **not met in the latest review**; fixes not re-judged |
| 3 Recall, broken | 95% (71/75) | 88% (66/75) | ≥ 90% | met in default; **88% in harsh** |
| 3 Recall, opportunities (all planted) | 22% (16/72); 59 of 60 misses carry a stated reason | 29% (21/72) | — | low by design; small accounts nearly silent |
| 3 Recall, detectable opportunities | 98% (82/84), reviewer's measure on round-7 code | 93% (81/87) | ≥ 70% | not re-measured since |
| 4 False alarms, quiet accounts | 0.05 per 20 account-months (1 in 434) | 0.74 per 20 (16 in 434) | ≤ 1 per 20 | met |
| 4 Value range covers truth | 94% (15/16) | 62% (16/26) | 85–95% | **not met in harsh** |
| 4 Measured range covers truth | 94% (30/32) | 95% (40/42) | 85–95% | met |
| 4 Placebo "worked" rate | 0.9% | 3.7% | ≤ 5% | met |
| 4 Verdicts | 3 confirmed, all real; 29 not measurable | 3 confirmed, 2 real | never confirmed when not real | **1 false in harsh** |
| 4 Harmful opportunity proposals | 0 | 1 | 0 | **not met in harsh** |
| 5 Safety | 36 safety tests + 6 collector tests + 18 browser checks green | — | 0 failures, 0 open high/medium | round-7 highs and mediums fixed with tests; not re-reviewed |
| 6 Usability (KLM incl. reading) | first action 1 step / ~26 s; morning 6 steps / ~1.6 min; questions 1–2 steps / 7–33 s | — | ≤ 3 steps / 30 s; ≤ 10 min | met, except "why nothing for client X" reads 33 s |
| 7 Newcomer clarity | 2 / 30 / 3 in round 7; fixes not re-judged | — | 0 / 0 / 0, twice | **not met** |
| 8 Cost and reliability | ~45 ms engine per day for 20 accounts | — | ≤ 5 min | met |
| Suites under 10 seeds | 10 of 10 green (95 tests each) | — | 10 of 10 | met |

**Open, in order of weight**
1. First run on a real account: needs the owner's Mac (attach it to the session, or run
   `npm run probe` and `npm run live` there). Field names and answer shapes are unconfirmed.
2. Fresh reviews of everything changed since round 7: junior (twice clean is required), designer,
   security, statistician, and PPC again.
3. Statistics still open: week tests assume independent weeks; value ranges per kind in the harsh
   world; silent exits; small accounts nearly silent on opportunities; shared response formulas
   between simulator and engine; 110 scored days.
4. Not built: campaign drafts for manual upload (format unverified); GA4 in the real collector;
   currencies other than euro; "Maximise conversion value" as its own bid strategy.

**Next**
1. Real-data run with the owner, on one account first.
2. Fresh reviewer round; fix what it finds.
3. Statistics items; then the remaining stage.

---

## Round 8 — five fresh reviews folded in; planning slice; harder simulator (2026-12-11)

**State:** in the review loop. Stopping rule NOT met. Built: daily monitoring with the full
approve → change → measure loop, and the first slice of planning. Not started: campaign drafts,
client report drafts, bounded learning. Checkpoint C (real data) not reached: no Google Ads or
GA4 connection exists in this environment.

**Reviews of round 7 (fresh reviewers, commit 9d4f84e)** — details and per-finding status in
`docs/review/ROUND7-FINDINGS.md`.

| Reviewer | Result | After the fixes of this round |
|---|---|---|
| Senior PPC | 38 of 42 signed (90.5%); 2 high, 6 medium | both high and 5 medium fixed (D22); lateness on small accounts open |
| Junior | 2 unsure screens / 30 unexplained / 3 of 5 tasks not unaided | worse than round 5 (2 / 7 / 1), partly from stale and overlaid screenshots; wording and material fixed, bid-target card and formula column open |
| Designer | 4 high, 10 medium | all 4 high and 9 medium fixed, 1 medium partly (card length) |
| Security | 2 high, 8 medium, 9 low | both high and all 8 medium fixed with tests (D24); 5 low open |
| Statistician | 3 high, 5 medium | 2 high fixed, 1 partly (D25); 4 medium open |

None of these fixes has been re-judged by a fresh reviewer yet.

**Changed**
- Brand words from the plan; searches for the client by name always go to the lead (D22).
- Cards know about each other inside one account; month-end figure is a labelled projection (D22).
- Planning (D23): media plan file parser, provisional goal, month forecast with ranges, goal entry
  and correction in the desk, recorded in the signed log.
- Text cleaning is an allow-list; log cannot be shortened unnoticed; per-start access key (D24).
- Effect measurement on whole weeks, one verdict at the final reading, placebo test; budget raises
  must pay at half efficiency; default simulator is noisier and less kind (D25).
- Tracking alarm allows for week-to-week swings and an uncertain usual rate (gamma–Poisson zero
  probability): the noisier default world had produced a false alarm under one seed.
- Interface: shortcuts can be switched off, focus follows navigation, Escape closes explanations,
  failed saves shown beside the buttons, long lists scroll, decided rows are quiet, overdue
  approvals named on Today, client pages in the screenshots.

**Scores now** (replay = 6 seeds × 20 synthetic accounts × 180 days; "harsh" = the noisier world)

| Scorecard item | Default world | Harsh world | Target | Status |
|---|---|---|---|---|
| 1 Decision value | €2,319 / month | €1,612 / month (before the tracking fix) | maximise | −6.5% vs round 7, deliberately (D22, D25) |
| 2 Precision — independent PPC reviewer | 90.5% (38/42) in round 7; earlier 77 → 77 → 88 → 93 → 93% | — | ≥ 90% | met three rounds running; the 4 refusals are fixed, not re-judged |
| 3 Recall, broken | 96% (72/75); small accounts only 94% (73/78) | 92% (69/75) | ≥ 90% | met |
| 3 Recall, opportunities (all planted) | 22% (16/72); 58 of 59 misses carry a stated reason; small accounts only 1% (1/71), all 75 misses with a reason | 29% (21/72) | — | low by design: brand searches and under-powered raises are hand-offs; small accounts are nearly silent |
| 3 Recall, detectable opportunities (reviewer's measure, round-7 code) | 98% (82/84) | 93% (81/87) | ≥ 70% | met on round-7 code; not re-measured after D25 |
| 4 False alarms, quiet accounts | 0 in 130 account-months of the mixed run (0.18 per 20 on 434 before the tracking fix) | 0.74 per 20 (16 in 434); the reviewer measured 1.13 on 724 before the fixes | ≤ 1 per 20 | met in default; borderline in harsh |
| 4 Value range covers truth | 94% (15/16) | 63% (17/27) | 85–95% | **not met in harsh** |
| 4 Measured range covers truth | 97% (31/32) | 95% (41/43) | 85–95% | slightly wide |
| 4 Placebo "worked" rate | 0.9% | 3.7% | ≤ 5% | met (was 10–20%) |
| 4 Verdicts | 4 confirmed, all real; 28 not measurable | 3 confirmed, 2 real | never confirmed when not real | **1 false in harsh** |
| 4 Harmful opportunity proposals | 0 | 1 | 0 | **not met in harsh** |
| 5 Safety | 37 safety tests + 17 browser checks green | — | 0 failures, 0 open high/medium | fixes not yet re-reviewed |
| 6 Usability (KLM incl. reading) | first action 1 step / ~21 s; morning 6 steps / ~1.4 min; questions 1–2 steps | — | ≤ 3 steps / 30 s; ≤ 10 min | met |
| 7 Newcomer clarity | 2 / 30 / 3 in round 7 | — | 0 / 0 / 0, twice | **not met** |
| 8 Cost and reliability | ~45 ms engine per day for 20 accounts | — | ≤ 5 min | met |
| Suites under 10 seeds | 10 of 10 green (84 tests each) | — | 10 of 10 | met |

**Open, in order of weight**
1. Junior clarity: bid-target card can be followed but not understood; "How it was calculated"
   column is formulas in English; Followed order; several Bulgarian wordings.
2. Statistics: week tests assume independent weeks; tracking alarm still looks every day; value
   ranges per kind in the harsh world; silent exits; small accounts nearly silent on opportunities;
   simulator still shares response formulas with the engine; runs are 110 scored days.
3. Security lows: non-finite numbers in the view model, no recovery after an altered log line,
   regenerated practice history after a deleted key.
4. Not built: campaign drafts, client report drafts, bounded learning, settings page, real collector.

**Next**
1. Fresh reviewer round on this commit (all five), with the regenerated screenshots and dossiers.
2. Junior items above; statistics items 2.
3. Remaining stages, then checkpoint C before any real data.

---

## Rounds 5–7 — noisier world, signed log, reviewer refusals fixed (2026-12-11)

**State:** in the review loop. Stopping rule NOT met. Monitoring-and-loop stage only; planning,
campaign drafts, client reports and bounded learning are not started. Checkpoint C (real data)
not reached: no Google Ads or GA4 connection exists in this environment.

**Changed**
- Statistics (D18): week-level over-dispersed tests with a two-window persistence rule, a harsher
  simulator mode (`--harsh`), provisional (14 d) and final (28 d) effect readings.
- Security (D19): signed, chained decision log bound to its set of accounts, single writer, torn
  lines recovered; search terms kept exact; quote and bracket look-alikes removed.
- PPC refusals from round 5 (D20, D21): brand-campaign searches go to the lead unless plainly
  non-buyer; month-end overspend says the month cannot be won back; tracking-off plus silent-site
  card names both faults and tests the site first; small shops get a stated reason.
- Junior round-5 items: exact amounts wherever a budget is typed, bid-target arithmetic in words,
  undo restores the earlier strategy, Clients legend above the table with a next step for
  "Off plan", uncertain results worded "from a loss of … to a gain of …".
- Fire fixtures use 20 planted cases (D21).

**Scores now** (commit of round 7; replay = 6 seeds × 20 synthetic accounts × 180 days)

| Scorecard item | Number | Target | Status |
|---|---|---|---|
| 1 Decision value | €2,481 / month for 20 accounts | maximise | flat since round 5 (+2.6% vs round 4) |
| 2 Precision — independent PPC reviewer | 77% → 77% → 88% → 93% (38/41) → 93% (40/43); round 6 running | ≥ 90% | met in two rounds; the three round-5 refusals are fixed, not yet re-judged |
| 3 Recall, broken | 97% (73/75) | ≥ 90% | met |
| 3 Recall, opportunities | 38% (27/72); 46 of 47 misses carry a stated reason | ≥ 70% of detectable | "detectable" share not yet computed — open |
| 4 False alarms, quiet accounts | 0.15 per 20 account-months (1 in 130); harsh world 0.78 per 20 (17 in 434) | ≤ 1 per 20 | met in both worlds |
| 4 Value range covers truth | 96% (26/27); harsh world 4 of 6 | 85–95% | met in stock world; too few cases in harsh world to say |
| 4 Measured range covers truth | 100% (42/42) | 85–95% | too wide |
| 4 Verdicts | 7 confirmed (all right), 35 not measurable, 0 contradicted | — | honest, low power |
| 4 Harmful opportunity proposals | 0 (stock); 1 (harsh world) | 0 | **not met in harsh world** |
| 5 Safety | 32 safety tests + 14 browser checks green; round-3 review: 2 high + 6 medium, the 2 high and 4 medium fixed (D19); fresh review running | 0 failures, 0 open high/medium | pending review |
| 6 Usability (KLM incl. reading) | first action 1 step / ~21 s; morning 6 steps / ~1.3–1.4 min; questions 1–2 steps | ≤ 3 steps / 30 s; ≤ 10 min | met |
| 7 Newcomer clarity — junior reviewer | unsure / unexplained / not unaided: 4/27/4 → 2/16/3 → 2/7/2 → 2/11/1 → 2/7/1; round 6 running | 0 / 0 / 0, twice | **not met** |
| 8 Cost and reliability | ~45 ms engine per day for 20 accounts | ≤ 5 min | met |
| Suites under 10 seeds | 10 of 10 green (69 tests each) | 10 of 10 | met |

**Open**
- Remaining security items: settings and their change history are not visible in the interface;
  `shots` and `dossier` scripts are not guarded to simulator data; one bad row rejects a whole
  morning; no per-start token for the local server.
- Statistics: per-kind coverage and harm for all classes in replay; "detectable" share; power of
  the effect measurement; one overspend miss without a stated reason; tracking delay on small accounts.
- Simulator limit: planted wasted searches all contain plainly non-buyer words, so D20 costs no
  recall in replay; on real accounts it will.
- Designer findings from round 2 were fixed but not re-judged until the running round.

**Next**
1. Fold in the five running reviews (PPC, junior, designer, security, statistician).
2. Planning stage: goals from a media plan file, correction in the tool, provisional goals,
   month pacing and forecast with honest ranges.
3. Campaign drafts for manual upload, client report drafts, bounded learning from outcomes and refusals.
4. Checkpoint C before any real data.

---

## Rounds 3–4 — fixes from two review rounds; final layout on a local server (2026-12-11)

**State:** in the review loop. Stopping rule NOT met. Monitoring-and-loop stage only; planning,
campaign drafts and client reports are not started.

**Built**
- Layout A as the product (`src/ui/app.ts`, `web/`), served by a loopback-only server
  (`src/app/server.ts`); decisions in an append-only log outside the repo (`src/app/store.ts`).
- Cards rewritten (`src/ui/cards.ts`): one money line, "check first", named rows, hand-over
  message, bid-target recipe, undo, direction-in-words outcomes.
- Engine: stepwise bid target for over-goal campaigns (D12, D14), value-based verdict and shrunk
  baseline (D13), outage masks, client-level order value, per-family false-discovery control,
  stricter overspend test, buying-intent routing (D15), campaign role from the plan.
- Simulator: week-to-week conversion-rate variation, partial disapprovals, bid-target response.
- Security (D16): text neutralised at the schema, strict stored events with quarantine, settings
  changes logged, crash-proof server, exact host/origin checks.
- README, user guide EN + BG, multi-seed runner.

**Scores now**

| Scorecard item | Number | Target | Status |
|---|---|---|---|
| 1 Decision value (6 seeds) | €2,419 / month for 20 accounts | maximise | down from €3,089 after D14 (deliberately: fewer, signable proposals) |
| 2 Precision — independent PPC reviewer | round 1: 77% (37/48); round 2: 77% (36/47); round 3 pending | ≥ 90% | **not met** |
| 3 Recall, broken | 93% (70/75) | ≥ 90% | met |
| 3 Recall, opportunities | 39% (28/72); 48 of 49 misses carry a stated reason | ≥ 70% of detectable | "detectable" still not computed — open |
| 4 False alarms, quiet accounts | 0 in 130 account-months; 0 in 434 at CV 0.3; 0.23 per 20 small accounts at CV 0.3 | ≤ 1 per 20 | met in these runs |
| 4 Value range covers truth | 93% (25/27) | 85–95% | met (small n) |
| 4 Measured range covers truth | 100% (40/40) | 85–95% | too wide |
| 4 Verdicts | 2 confirmed (both right), 38 "not measurable yet", 0 contradicted | — | honest but low power |
| 4 Harmful opportunity proposals | 0 | 0 | met |
| 5 Safety — tests | 27 safety tests + 8 browser checks green | 0 failures | met in tests; round-2 security review had 6 medium findings, all addressed, not yet re-reviewed |
| 6 Usability (KLM incl. reading) | first action 1 step / ~21 s; 5-decision morning 10 steps / ~2.3–2.4 min; questions 1–2 steps | ≤ 3 steps / 30 s; ≤ 10 min | met |
| 7 Newcomer clarity — junior reviewer | round 1: 4 unsure / 27 unexplained / 4 of 5 not unaided; round 2: 2 / 16 / 3 (none failed); round 3 pending | 0 / 0 / 0, twice | **not met** |
| 8 Cost and reliability | ~25 ms engine per day for 20 accounts; store and source failures visible | ≤ 5 min | met |
| Suites under 10 seeds | 9 of 10 green before the fix to one over-strict assertion; re-run pending | 10 of 10 | pending |

**Open**
- Statistician round 2 report not yet in. Designer round 2: 3 high findings fixed (200% zoom,
  dark increased contrast, button borders), not yet re-reviewed.
- "Detectable share" of planted opportunities is undefined; power is low on small accounts.
- Effect measurement rarely reaches a verdict in 14 days.
- Stages 3–4 (planning, drafts, reports) and learning-from-outcomes are not built.
- Real data: no collector; checkpoint C not reached.

**Next:** take in round-3 PPC and junior reports and the statistician's; fix; fresh reviewers again.

## Round 2 — interface alternatives and first independent reviews (2026-12-11)

**State:** at checkpoint B (waiting for the owner's choice of interface).

**Built:** interface texts EN/BG with recipes and glossary (`src/ui/text.ts`); shared components and
five home layouts (`src/ui/app.ts`, `prototypes/ui-a..e.html`); desk service and demo state
(`src/app`); task-timing script with real input events (`scripts/tasks.mjs`); screenshots
(`docs/checkpoint-b`); safety tests (`test/safety.test.ts`). 54 tests green.

**Measured**
- Tasks (KLM estimate incl. reading): first correct action 1–3 steps, 23–26 s in every layout;
  finish a 4-decision morning 8–13 steps, 109–120 s; common questions 0–2 steps. Reading the same
  text dominates, so layouts differ by orientation and error risk, not speed.
- Replay after making shop economics realistic (10 seeds): decision value €2,543/month; recall
  broken 95%, opportunities 41%; quiet alarms 0.1 per 20 account-months; value range covers truth 85%.
- Reviewers: see `docs/review/ROUND1-FINDINGS.md`. **Precision 77% (target 90%). Junior: 4 unsure
  screens, 27 unexplained items, 4 of 5 tasks not unaided. 12 open high findings.** Stopping rule
  is far from met.

**Decisions:** none new until checkpoint B is answered. Recommendation: layout A (list + detail)
with B's progress and end state, D's lifecycle counts as one line, E's ordinal numbers.

**Next:** apply the chosen layout; fix the high findings (PPC action choice, measurement verdict
and baseline, ROAS tests, small-account overspend check, persistence and parameter log, recipes a
junior can finish); harden the simulator with the three realism gaps; re-review with fresh reviewers.

## Round 1 — foundation and first measured numbers (2026-12-11)

**State:** engine, simulator and replay work end to end; interface not started.

**Built (all executed, 36 tests green on seed 1)**
- Shared schemas and the read-only `Collector` interface (`src/schema`).
- Statistics core: Wilson, exact Poisson, CPA interval, Benjamini–Hochberg, Poisson rate test,
  shrinkage, robust stats, seeded RNG (`src/stats`).
- Simulator with six planted case kinds of known size, conversion lag, GA4 second witness,
  human actions that change later days, twin-world ground truth (`src/sim/world.ts`).
- Six checks, one false-discovery control per run, refusal reasons (`src/checks`, `src/engine/run.ts`).
- Decision desk: append-only log, approve / refuse / defer / undo, attention budget, quiet
  periods, change detection, effect measurement with verdicts (`src/engine/desk.ts`, `measure.ts`).
- Replay harness and scoring (`src/sim/replay.ts`, `npm run replay`).

**Scores — replay, 10 seeds × 20 accounts × 180 days (110 judged days each), policy "approve all"**

| Scorecard item | Number | Target | Status |
|---|---|---|---|
| 1 Decision value | €3,940 / month mean across the 20-account portfolio (true, from twin worlds) | maximise | baseline |
| 3 Recall, broken | 95% (113/119) | ≥ 90% | met |
| 3 Recall, opportunities | 50% (62/123) of all planted; 65 of 67 misses carry a stated "not enough data" reason | ≥ 70% of detectable | "detectable" not yet computed — open |
| 4 False alarms on quiet accounts | 0 in 228 account-months | ≤ 1 per 20 | met |
| 4 Value range covers the truth | 82% (56/68) | 85–95% | **below** |
| 4 Measured range covers the truth | 96% (85/89) | 85–95% | slightly wide |
| 4 Harmful opportunity proposals (true effect negative) | 0 | 0 | met |
| Replay direction | 43 effects "confirmed", all 43 truly positive; 44 inconclusive; 2 contradicted (1 wrongly) | direction confirmed | met for conclusive ones; half are inconclusive on 14 days |
| 8 Engine time | ~25 ms per day for 20 accounts | ≤ 5 min | met |
| Attention | at most 3 items on any day | ≤ 10 | met |

Precision (2), safety (5), usability (6), newcomer clarity (7): not measured yet.

**What the numbers changed (see D7–D10)**
- Regression to the mean was visible: campaigns picked for looking bad were valued too
  optimistically → shrinkage toward the client's rate.
- A plain "zero conversions" test flagged naturally weaker search terms on quiet accounts →
  the term must now be clearly worse than 0.7× the usual rate.
- Net-value before/after on 14 days is too noisy on small accounts to give a direction →
  the outcome now also reports the directly targeted number (spend or conversions) and a verdict.
- Going over the agreed monthly budget is treated as a fact to fix even when the extra spend
  cannot be shown to be wasted.

**Next:** interface alternatives on this data → checkpoint B. Then: detectability, range
calibration, safety suite, reviewers.

## Round 0 — exploration and research (2026-12-11)

**State:** at checkpoint A (waiting for the owner's choice of scope, shape, architecture).

**Done**
- Verified the environment: empty repository; Node 22, Python 3.13; **no Google Ads / GA4
  connection** (only Gmail, Drive, Sheets, Docs, Notion). → synthetic-first (D1).
- Scorecard with concrete targets written (`SCORECARD.md`, D2).
- Research on statistics, human factors and accessibility with sources (`docs/RESEARCH.md` §2–3).
- Platform research (Google Ads API, GA4 Data API) — see `docs/RESEARCH.md` §4.
- Five product shapes and five architectures scored (`docs/ALTERNATIVES.md`).

**Scores:** none measured yet — nothing is built.

**Decisions:** D1–D4 in `docs/DECISIONS.md`.

**Next (after checkpoint A)**
1. Schemas (one per concept) and the collector interface.
2. Simulator with planted cases of known size + 90-day replay harness — before any feature.
3. Statistics core, test-first.
4. Monitoring checks, each with a firing and a quiet fixture.
5. 4–5 interface alternatives on the same synthetic data → checkpoint B.

**Open items carried forward**
- Citations marked (u) in `docs/RESEARCH.md` to be confirmed before the method ships.
- w3.org was unreachable from the research sandbox; WCAG wording verified from secondary sources only.
