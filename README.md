# Decision desk

A read-only, human-in-the-loop decision system for an agency PPC team. It reads Google Ads and
GA4 data, finds what stands between each client and its goal, and hands a person one decision at
a time: what is happening, why we think so, exactly what to do in Google Ads, what it is worth,
how to undo it and when its effect will be read. The person approves and makes the change by
hand; the desk then finds the change in the account and measures the result.

**It never changes an ad account, never sends anything, and stores no credentials.**

Status: runs on **practice data** (invented accounts from a simulator). Real accounts are
connected only after checkpoint C — see "Connecting real accounts" below.

## Run it

Requires Node 22 or newer.

```
npm install
npm start
```

Open the link that `npm start` prints (it looks like `http://localhost:4173/?k=…`). The part after
`k=` is a one-time key for this start: without it the desk shows nothing, so other programs and
users on the same computer can neither read it nor decide in it. The interface is in Bulgarian by
default; the switch is top right.
Your decisions are kept in a folder outside this repository
(`~/Library/Application Support/ppc-decision-desk` on a Mac; set `PPC_DESK_DATA` to change it).

## What is where

| Path | What |
|---|---|
| `SCORECARD.md` | The eight criteria every choice is judged by, with targets and current numbers |
| `PROGRESS.md` | What was done each round, the scores, what is next |
| `docs/USER-GUIDE.bg.md`, `docs/USER-GUIDE.en.md` | Guide for the person using the desk |
| `docs/RESEARCH.md` | The source for every method used |
| `docs/DECISIONS.md`, `docs/ALTERNATIVES.md` | Decisions with the alternatives rejected |
| `docs/review/` | Independent reviewers' material and findings |
| `src/` | Schemas, statistics, checks, engine, simulator, service, interface (see `CLAUDE.md`) |

## Prove it

```
npm test                         # all suites (63 tests), synthetic accounts only
node scripts/seeds.mjs 10        # the same under 10 random seeds
npm run replay -- --seeds 10     # scorecard numbers: value, recall, false alarms, calibration
npm run replay -- --seeds 10 --quiet --cv 0.3 --small   # false alarms under harsher noise
npm run tasks                    # task steps and times; browser safety and behaviour checks
```

## Connecting real accounts (not done yet — checkpoint C)

All data enters through one interface, `Collector` in `src/schema/index.ts`, which has only
`fetch…` methods. The simulator is the only implementation today. A real collector will read
Google Ads and GA4 through read-only connections and hand the engine the same validated
snapshot; nothing else in the system changes. Before the first run on real data the owner
confirms what is read, what is stored and where.

## Rules that never bend

See `CLAUDE.md`. In short: read-only; every number from code, traceable; outside text is data;
no proposal from noise; everything reversible; learning only inside written bounds; no client
data in this repository.
