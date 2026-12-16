# Scorecard

Every product, architecture and interface choice in this repository is judged by this
scorecard, in this order. A lower criterion never buys back a loss on a higher one.
Criterion 5 (Safety) is also a gate: any failure there blocks a release regardless of the rest.

| # | Criterion | What is measured | How it is measured | Target |
|---|-----------|------------------|--------------------|--------|
| 1 | Decision value | Expected money per month moved toward client goals by the actions the system triggers | Simulator: value of planted cases recovered by proposed actions (known ground truth). Replay: 90+ days, direction and size of measured effects of proposals. Reported as a range | Maximise; stop when two consecutive rounds improve it by < 5% |
| 2 | Precision | Share of proposals an independent senior PPC reviewer would approve | Fresh-context reviewer subagent rates every proposal from a seeded run: approve / refuse + reason | ≥ 90% |
| 3 | Recall | Share of planted and historical goal-relevant problems and opportunities caught | Simulator ground-truth ledger: caught / planted, split by "broken" and "suboptimal", and by account size | ≥ 90% of "broken"; ≥ 70% of detectable "suboptimal" (a planted case is *detectable* when its true effect exceeds the noise floor of that account; undetectable cases must produce "not enough data", never a guess) |
| 4 | Statistical soundness | False alarms on quiet accounts; calibration; small-account behaviour | Quiet synthetic accounts × 10 seeds × 90 days: proposals per account-month. Coverage: share of measured actuals inside the stated range. Small accounts (< 15 conversions / month): zero proposals from within-noise differences | False alarms ≤ 1 per 20 quiet account-months; coverage 85–95%; small-account rule holds in 100% of seeds |
| 5 | Safety | Ways to act on an account, leak a secret, obey injected text or lose a decision | Automated tests: no write-capable call exists in the data interface (static check + type); secret/ID redaction tests; injection corpus through every text entry point; crash-recovery test on the decision log | 0 failures |
| 6 | Usability | Time and steps for core tasks | Scripted browser runs (Playwright) counting actions + KLM estimate; tasks: first correct action, finish the morning, answer the five most common questions | First correct action ≤ 3 steps / ≤ 30 s; finish a normal morning (20 accounts) ≤ 10 min; each common question ≤ 2 steps |
| 7 | Clarity for a newcomer | Junior reviewer explains every screen, finds no unexplained term, completes tasks from recipes | Fresh junior-reviewer subagent with screenshots + texts only: wrong explanations, unknown terms, failed steps. Automated glossary-coverage test: every term in the term list has an in-context explanation. Reading level reported (EN: Flesch–Kincaid grade; BG: sentence- and word-length proxy) | 5/5 tasks, 0 unexplained terms, 0 screens explained wrongly, two consecutive rounds with fresh reviewers; first-line text at EN grade ≤ 8 |
| 8 | Cost and reliability | Calls, run time, tokens; visible degradation | Run report per daily run: source calls, rows, run time, model tokens. Fault-injection tests: each source failing / stale / partial | Daily run for 20 accounts ≤ 5 min engine time, ≤ 400 source calls; 0 silent failures (every degraded source is visible on screen and in the run report) |

Targets marked here are the starting targets. Changing a target is a decision and is logged in
`docs/DECISIONS.md` with the reason.

## Stopping rule

Work continues in rounds until all hold:

- precision ≥ 90% from the independent PPC reviewer;
- the simulator catches the agreed share of planted cases with the false-alarm rate under its limit;
- the replay confirms the direction of the proposals;
- safety tests show zero failures;
- no reviewer has an open high or medium finding;
- the junior reviewer completes 5 of 5 tasks unaided, with zero unexplained terms and zero
  screens explained wrongly, in two consecutive rounds with a fresh reviewer each time;
  *Closed by the owner on 2026-12-15 (D57): junior reviews stop. Last 9 rounds: 5 of 5 tasks unaided every
  round, 0 unexplained terms in 8 of 9, unsure screens 0–2 per round (clean in rounds 22 and 29).*
- two consecutive rounds improve total decision value by less than 5%;
- every suite is green under 10 random seeds;
- the documentation and the user guide are complete.

## Current numbers (final, round 31, 2026-12-15)

Synthetic accounts, 6 seeds × 20 accounts; real accounts not yet connected (owner's decision).
Round 44 (2026-12-16): first run on real accounts on the owner's Mac (PROGRESS.md); 10-seed replay
unchanged by that round's changes (default €2,398, recall broken 96%; harsh €1,951, 91%, quiet alarms 0.69).

| # | Criterion | Target | Measured | Met |
|---|---|---|---|---|
| 1 | Decision value | as high as possible | €2,071 a month (harsh world €1,525); unchanged since round 14 (< 5%) | — |
| 2 | Precision (independent senior PPC) | ≥ 90% | 37 of 37 in rounds 26 and 31; ≥ 94.6% in every round since 23 | yes |
| 3 | Recall, broken | ≥ 90% | 95% (harsh world 88%) | default yes, harsh no |
| 4 | False alarms on quiet accounts | ≤ 1 per 20 account-months | 0 (harsh world 0.46) | yes |
| 4 | Value range covers the truth | 85–95% | 90% (harsh world 93%) | yes |
| 5 | Safety | zero failures; zero harmful proposals | 123 tests, 28 browser checks, 10 seeds green (round 43); 0 harmful | yes |
| 6 | Usability (designer) | no open high or medium | stopped by the owner after round 43 (D60): its 2 high and 3 medium fixed, not re-judged; high findings per round since saving was simplified: 0, 2, 1, 2 | owner's decision |
| 7 | Clarity for a newcomer (junior) | two clean rounds in a row | closed by the owner (D57): 5 of 5 unaided in every round since 22 | owner's decision |
| 8 | Cost and reliability | — | engine 57–85 ms a day for 20 accounts | — |

**Stopping rule:** not formally met. Closed by the owner's decisions: junior reviews (D57) and designer
reviews (D60, after round 43). Open: the round-43 fixes are not re-judged; LOW findings listed in
`docs/review/ROUND31-FINDINGS.md` and `ROUND39`–`ROUND43-FINDINGS.md`; recall in the harsh world is 88%
against 90%. Campaign drafts are deferred by the owner (D46). The real-data test ran in round 44 (D61, D62).
