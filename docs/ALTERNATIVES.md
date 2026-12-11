# Alternatives considered before checkpoint A

Status: proposal awaiting the owner's choice. Scores are **design judgement** on a 1–5 scale
against `SCORECARD.md`; nothing here is measured yet. Measured numbers replace them once the
simulator and replay exist.

## 1. The job to be done

An agency PPC lead and juniors look after up to 20 Google Ads accounts, many with few
conversions. Each morning someone must answer, per client: *are we on course for the goal; is
anything broken; what is the one thing worth doing; did what we did last time work?* Then, less
often: plan budgets and tests, build campaigns, write the client report.

The scarce things are attention and trustworthy evidence, not data. So the product is judged by
goals reached per unit of human attention, and the unit of the product is **a decision**, not a
chart.

A decision item always carries: what is happening (number, period) · why we think so (evidence,
strength) · exactly what to do and where (a recipe) · what it is worth (money/month, range) · by
when · effort · how to undo · when and how the effect will be read. An item missing the action
or the place is not shown.

## 2. Product shape — five alternatives

Weights follow the scorecard order: decision value 30, precision 20, recall 15, statistical
soundness 12, usability 9, newcomer clarity 9, cost/reliability 5. Safety is a gate (pass / risk).

| | Shape | The home screen is… | Strongest at | Weakest at |
|---|---|---|---|---|
| S1 | **Decision queue** | One ranked list of decisions across all clients, capped by the daily attention budget | Money-ranked focus; seconds to first action | What is *not* in the queue is invisible; goal context thin |
| S2 | **Goal scoreboard** | A clients × goals matrix (on course / at risk / off), drill into a client | Orientation; "how are we doing" | Shows state, not action; 20 rows × many cells invite reading noise as signal |
| S3 | **Morning brief** | A written daily briefing per client with approve buttons inline | Newcomer clarity; reads like a colleague | Linear, no state, hard to deep-link; prose next to numbers is where untraceable figures creep in |
| S4 | **Action lifecycle board** | Columns: proposed → approved → change seen → measuring → result | Closing the loop; calibration; accountability | Slow path to "what needs me now"; goal context missing |
| S5 | **Goal driver workbench** | Per client, the goal broken into its drivers (budget, clicks, conversion rate, value) with the gap located | Diagnosis depth; expert trust | Expert-only; analysis without a decision; slowest |

| Criterion (weight) | S1 | S2 | S3 | S4 | S5 |
|---|---|---|---|---|---|
| 1 Decision value (30) | 5 | 3 | 3 | 4 | 3 |
| 2 Precision (20) | 4 | 3 | 3 | 4 | 3 |
| 3 Recall (15) | 3 | 4 | 3 | 3 | 4 |
| 4 Statistical soundness (12) | 4 | 3 | 3 | 5 | 3 |
| 5 Safety (gate) | pass | pass | risk | pass | pass |
| 6 Usability (9) | 5 | 3 | 3 | 3 | 2 |
| 7 Newcomer clarity (9) | 4 | 3 | 5 | 3 | 2 |
| 8 Cost / reliability (5) | 4 | 4 | 2 | 4 | 3 |
| **Weighted (max 5)** | **4.24** | 3.20 | 3.13 | 3.79 | 2.97 |

### Recommended: S6 "Decision desk" — S1 as the spine, with the parts of the others that pay

No single shape wins every high-weight row: S1 loses recall and goal context, S4 owns the loop.
S6 keeps one idea per level of depth:

1. **Today** (from S1): one calm sentence on a quiet day; otherwise the ranked decisions within
   the attention budget, broken things first. Each opens to its recipe.
2. **Clients** (from S2, reduced): one row per client — goal, course toward it as a range, and
   the count of open decisions. Only cells that need action are marked. This restores recall
   ("why is nothing shown for client X?" → the refusal reasons are one click away).
3. **Followed actions** (from S4): what was approved, whether the change was detected in the
   account, and the measured effect with its uncertainty. Feeds the per-proposal-type track record.
4. **Evidence** (from S5), one step below any decision: the driver breakdown, the method, then
   the raw rows. Never on the first level.
5. From S3 only the *voice*: first lines are plain sentences, but generated from templates over
   computed values — no free model prose carries a number.

Later stages add **Plan** (goals, budgets, forecasts, tests), **Drafts** (campaign builds for
manual upload) and **Reports** (client report drafts) as sections of the same desk.

Estimated score: decision value 5, precision 4, recall 4, soundness 5, usability 4, clarity 4,
cost 4 → **4.42**, safety pass. The cost of the composite is more surface to keep simple; the
junior reviewer and the task timings at checkpoint B decide whether each part stays.

Checkpoint B will still build 4–5 genuinely different *interfaces* for this shape (e.g. list +
detail pane, single-focus card stack, client matrix-first, timeline-first, keyboard-first
command layout) on the same synthetic data, and measure them.

## 3. Architecture — five alternatives

Fixed constraints: read-only; client data never in the repository; every number reproducible
from stored inputs; one schema per concept; Mac desktop; the Google Ads / GA4 connections are
reached through MCP, and in this environment they are **not present** (verified: only Gmail,
Drive, Sheets, Docs and Notion connectors exist).

| | Architecture | Sketch |
|---|---|---|
| A1 | **Local-first TypeScript app** | One language. Collector → validated raw snapshots (files outside the repo) → deterministic engine → append-only decision log → local web interface on `localhost`. Collector is an interface with three implementations: simulator (now), an MCP-driven fetch (when connections exist), a direct read-only API client (optional later) |
| A2 | Python engine + TypeScript interface | pandas/scipy for statistics, a separate web front end, JSON between them |
| A3 | Claude-hosted | A scheduled cloud session fetches via MCP, runs the engine, publishes a hosted page; decisions kept in the page's database |
| A4 | Hosted web service | Server + Postgres + login + OAuth to the Google Ads API, always on |
| A5 | Spreadsheet-centred | Google Sheets as store and interface, scripts for rules |

| Criterion | A1 | A2 | A3 | A4 | A5 |
|---|---|---|---|---|---|
| Safety: no write path, no stored credentials, data stays local | 5 | 5 | 3 (client data on a hosted page) | 2 (stores OAuth tokens; attack surface) | 2 (share links; formulas execute text) |
| Reproducible runs from stored inputs | 5 | 4 | 3 | 4 | 1 |
| One schema shared by every layer | 5 | 2 (two languages, two definitions) | 4 | 4 | 1 |
| Statistical tooling | 4 (small tested core written here) | 5 | 4 | 4 | 2 |
| Interface control (keyboard, WCAG, deep links, state) | 5 | 5 | 3 (page limits) | 5 | 1 |
| Setup effort for the owner | 3 (install Node, one command) | 2 | 5 (nothing to install) | 1 | 4 |
| Cost and reliability, visible degradation | 5 | 4 | 3 (needs a session per refresh) | 2 | 3 |
| **Total (35)** | **32** | 27 | 25 | 22 | 14 |

### Recommended: A1, with the collector boundary doing the heavy lifting

```
 media plan file ──┐
                   ▼
 [Collector] ──► raw snapshot ──► [Engine: checks, statistics, value, ranking] ──► proposals
  simulator │     (validated,      deterministic, seeded, versioned parameters        │
  MCP fetch │      immutable,                                                           ▼
  API later │      outside repo)                                   [Decision log: append-only]
                                                                    approve · refuse(reason) ·
 [Model at the edge: wording and plans only; output                 defer · undo · settings
  validated against computed values before display]                           │
                                                                              ▼
                              [Interface: Today · Clients · Followed actions · Evidence]
                                                                              │
                         next snapshot ──► change detection ──► effect measurement ──► calibration
```

- **Collector interface** is read-only by construction: it exposes only `fetch*` methods that
  return validated rows; there is no method that could change an account.
- **Snapshots** are immutable and stored outside the repository; a run is a pure function of
  (snapshot, parameters version, seed). Replay over 90+ days is the same function on older snapshots.
- **Decision log** is append-only; current state is derived from it, so nothing a human decided
  can be lost and every step can be undone.
- **Learning** writes only to a parameters file with declared bounds; each change is a logged,
  reversible event.
- **Trade-off accepted:** the owner runs one command on the Mac instead of opening a hosted
  link. A3's convenience can be added later as a *publisher* of the same snapshot without
  changing the core.

## 4. Proposed scope and order

All four areas of the specialist's work are in scope. Order by decision value and by what the
later parts depend on:

1. **Foundation** — schemas, simulator with planted cases, 90-day replay, statistics core,
   goals (media-plan import, provisional goals, correction in the tool).
2. **Daily monitoring and optimisation with the full loop** — broken checks, opportunity
   checks, value ranges, attention budget, recipes, approve / refuse / defer / undo, change
   detection, effect measurement, calibration and track record. This is where goals are won or
   lost daily, and every later part reuses its loop.
3. **Strategy and planning** — pacing, budgets, forecasts with ranges, test plans.
4. **Campaign drafts** for manual upload and **client report drafts**.

Stages 3–4 are built after stage 2 passes its stopping-rule checks, because their proposals are
judged by the same loop.
