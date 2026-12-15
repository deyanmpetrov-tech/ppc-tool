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

Open the link that `npm start` prints (it looks like `http://127.0.0.1:4173/#k=…`). The part after
`#k=` is a one-time key for this start. It stays in that browser tab and is never sent as a cookie:
without it the desk shows nothing, so other programs and users on the same computer can neither
read it nor decide in it. The interface is in Bulgarian by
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

## Connecting real accounts (first version — not yet run against a live account)

Decided at checkpoint C (D26): the desk reads real accounts **only on the owner's computer**,
through the owner's own local Google Ads MCP server. The desk holds no credentials: it starts
that server, asks it read-only questions through one allowed tool, and turns the answers into the
same validated snapshot the simulator produces. Only euro accounts with spend in the last 30 days
are read. GA4 is optional and read the same way, through its own local MCP server (step 5); without
it the "counting stopped" alarm has one witness instead of two.

What has been run: the collector against a stand-in MCP server with invented accounts
(`test/collect.test.ts`). What has not: any real account. Field names follow the Google Ads API
reference and are confirmed only by the first local run; a refused field shows as a failed source.

1. Find out what your MCP server offers (prints tool names and argument shapes, no account data):
   `npm run probe -- <the command that starts your MCP server> [its arguments]`
2. Write `collector.json` in the data folder (`~/Library/Application Support/ppc-decision-desk`):
   ```json
   { "ads": { "command": "<command>", "args": ["<arguments>"], "tool": "<name of the query tool>",
              "mode": "gaql", "argCustomer": "customer_id", "argQuery": "query",
              "managerId": "<manager account number>" } }
   ```
   `mode` is `gaql` when the tool takes one query string, `structured` when it takes resource,
   fields and conditions separately. The file stays on your computer, outside the repository.
3. If the mapping needs fixing, `npm run live -- --shape` prints the shape of one answer with
   every value replaced by its type, which is safe to share.
4. `npm run live` reads the accounts and prints the link to open. It writes `accounts.csv`
   (alias and name of each account; account numbers are not kept) so that goals can be given in
   `plan.csv` (`client_id,goal,target,monthly_budget[,value_per_result,margin]`). An account
   without a goal gets a provisional one to confirm on its page.
5. Optional, GA4: add a `ga4` block to `collector.json` that starts your GA4 MCP server and names its
   report tool, with one GA4 property number per account alias from `accounts.csv`:
   ```json
   "ga4": { "command": "<command>", "args": ["<arguments>"], "tool": "run_report",
            "argProperty": "property_id", "properties": { "acc-abcdefghij": "<property number>" } }
   ```
   The desk asks only for daily sessions and key events (`dimensions: ["date"]`,
   `metrics: ["sessions", "keyEvents"]`). A property that cannot be read shows as a failed GA4 source
   for that client; its Google Ads checks still run. Property numbers stay in `collector.json` only.

Stored on your computer, in the private data folder: the signed decision log and a copy of the
last 14 mornings of daily totals (no search terms). Nothing is sent anywhere.

## Rules that never bend

See `CLAUDE.md`. In short: read-only; every number from code, traceable; outside text is data;
no proposal from noise; everything reversible; learning only inside written bounds; no client
data in this repository.

Summary in Bulgarian: `docs/SUMMARY.bg.md`.
