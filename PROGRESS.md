# Progress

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
