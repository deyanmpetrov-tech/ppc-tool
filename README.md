# Decision desk

A read-only, human-in-the-loop decision system for an agency PPC team. It reads Google Ads and
GA4 data, finds what stands between each client and its goal, and hands a person one decision at
a time: what is happening, why we think so, exactly what to do in Google Ads, what it is worth,
how to undo it and when its effect will be read. The person approves and makes the change by
hand; the desk then finds the change in the account and measures the result.

**It never changes an ad account, never sends anything, and stores no credentials.**

Status: runs on **practice data** (invented accounts from a simulator) and, on the owner's Mac only, on
**real accounts** through the owner's local MCP server (first run 2026-12-16) — see "Connecting real accounts" below.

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

## Connecting real accounts (first run on real accounts: 2026-12-16)

Decided at checkpoint C (D26): the desk reads real accounts **only on the owner's computer**,
through the owner's own local MCP server. The desk holds no credentials: it starts that server,
asks it read-only questions, and turns the answers into the same validated snapshot the simulator
produces. Only euro accounts with spend in the last 30 days are read.

**Only named read tools can ever be called.** The list is fixed in code (`READ_TOOLS` in
`src/collect/live.ts`); a configuration can only pick from it, and the MCP client refuses any other
name before anything is sent. Tools that write (for example the Tag Manager tools `gtm_create_workspace`,
`gtm_save_entity`, `gtm_delete_entity`) are not on it. Every Google Ads question is a plain SELECT.

### With the Claude Desktop extension "Google Ads · GA4 · Tag Manager (local)"

`scripts/claude-extension.mjs` starts the extension's server the way Claude Desktop does: it reads the
extension's manifest and its saved settings and passes them to the server without printing them. Tag
Manager editing is always switched off and a forced new sign-in is never asked for.

1. Check what the server offers (tool names and argument shapes only, no account data):
   `npm run probe -- node scripts/claude-extension.mjs <extension id>`
2. Write `collector.json` in a private folder outside the repository, for example `~/.ppc-desk/`:
   ```json
   { "ads": { "command": "node", "args": ["<repo>/scripts/claude-extension.mjs", "<extension id>"],
              "tool": "search_search", "mode": "structured", "managerId": "auto" },
     "ga4": { "command": "node", "args": ["<repo>/scripts/claude-extension.mjs", "<extension id>"],
              "tool": "ga4_run_report", "autoLink": true } }
   ```
   `managerId: "auto"` finds the one manager account the signed-in user can open, so its number is never
   written down; with none or several it stops and says so (then write the number instead). `autoLink`
   finds each account's GA4 property from the property's own link to Google Ads; an account linked to
   several properties is not guessed (name one under `ga4.properties`, keyed by the alias from `accounts.csv`).
   `verticals` (alias → `leadgen` or `ecommerce`) overrides the guess "a shop reports sales value in the
   last 30 days, other than Google's default of 1 per result".
3. `PPC_DESK_DATA=~/.ppc-desk npm run live [-- --port 4174]` reads the accounts and prints the link to
   open. It writes `accounts.csv` (alias, name, status; account numbers are not kept) so that goals can
   be given in `plan.csv` (`client_id,goal,target,monthly_budget[,value_per_result,margin]`). An account
   without a confirmed goal gets no performance proposals; its page suggests a provisional goal.

### With another Google Ads / GA4 MCP server

Same file, with that server's command; `tool` must be one of the names in `READ_TOOLS` (`mode: "gaql"`
when it takes one query string). `npm run live -- --shape` prints the shape of one answer with every
value replaced by its type, which is safe to share.

### What Google Ads does not give

Changes to conversion actions are not part of Google Ads change history (`change_event`), so the desk
cannot see from the account when a conversion action was switched off; "counting stopped" still works
from the daily figures and the actions' current status.

Stored on your computer, in the private data folder: the signed decision log and a copy of the
last 14 mornings of daily totals (no search terms). Nothing is sent anywhere.

## Rules that never bend

See `CLAUDE.md`. In short: read-only; every number from code, traceable; outside text is data;
no proposal from noise; everything reversible; learning only inside written bounds; no client
data in this repository.

Summary in Bulgarian: `docs/SUMMARY.bg.md`.
