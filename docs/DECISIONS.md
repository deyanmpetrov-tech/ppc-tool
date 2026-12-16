# Decision log

Newest last. Each entry: decision, why, alternatives rejected.

## D1 — Build and prove on synthetic accounts first (2026-12-11)
Google Ads and GA4 connections are not available in this environment (verified by searching the
available tools). All work proceeds on synthetic accounts behind one collector interface;
checkpoint C stays closed until real access exists.
Rejected: waiting for access (blocks all work); using Drive/Sheets exports as a stand-in (would
pull client data toward the repository and the brief forbids reading earlier PPC documents).

## D2 — Scorecard targets set (2026-12-11)
Concrete targets written into `SCORECARD.md` (e.g. false alarms ≤ 1 per 20 quiet account-months,
recall ≥ 90% broken / ≥ 70% detectable suboptimal, first correct action ≤ 3 steps / 30 s).
Why: the brief names the criteria but leaves several limits to us; a limit must exist before the
thing it judges is built. "Detectable" is defined against the account's noise floor so that small
accounts are judged on saying "not enough data", not on guessing.
Rejected: one recall number for all cases (would reward guessing on small accounts).

## D3 — Statistical defaults are settings with bounds (2026-12-11)
The defaults in `docs/RESEARCH.md` §2 start as visible settings; learning may move them only
inside the stated bounds, and the false-discovery level may only tighten.
Rejected: hard-coded constants (invisible, not reversible); free learning (could weaken a
safeguard silently — hard rule 6).

## D4 — Proposed product shape and architecture (awaiting checkpoint A)
Proposal: shape S6 "Decision desk", architecture A1 "local-first TypeScript app". See
`docs/ALTERNATIVES.md` for the five alternatives of each and their scores. Not final until the
owner answers checkpoint A.

## D5 — Checkpoint A answered by the owner (2026-12-11)
Shape S6 "Decision desk"; architecture A1 local-first TypeScript; order: foundation → daily
monitoring with the full loop → planning → drafts and reports.
Attention budget: **up to 10 decisions per day** across all clients (the owner's own figure; the
recommendation was 5). Learning bounds for this setting become 3–10: learning may lower it,
never raise it above what the owner set.
Rejected: see `docs/ALTERNATIVES.md`.

## D6 — Stack details (2026-12-11)
TypeScript on Node 22, zod for the single schema per concept, vitest. Statistics are a small
tested core written here (no native or Python dependency). Decision log is an append-only JSONL
file; state is derived by replaying it. Interface is served from a local read-only HTTP server.
Rejected: SQLite (native/experimental module, harder to diff and replay); a UI framework for the
prototypes (adds weight before the interface shape is chosen at checkpoint B).

## D7 — Value of a conversion defaults to break-even at the goal (2026-12-11)
When the media plan gives no money value, a conversion is valued at the target cost (CPA goals)
or revenue is valued at 1 ÷ target (ROAS goals). Most conservative assumption that still ranks
by money; labelled in the interface; replaced as soon as the plan gives a real value.
Rejected: a multiple of the target (arbitrary); no money ranking (breaks "goal first").

## D8 — Search terms must be clearly worse than 0.7× the usual rate (2026-12-11)
The fire/quiet fixture showed false positives on quiet large accounts when testing against the
average rate. Null rate = 0.7 × usual, p ≤ 0.002, inside the run's false-discovery control.
Measured: quiet alarms 0 / 228 account-months; opportunity recall 62% → 50%. Rejected: 0.5×
(recall 48%, no further gain in false alarms); testing against the average (false alarms).

## D9 — Outcomes report the targeted number and a verdict (2026-12-11)
Net value before/after had the right sign only ~55–60% of the time on 14 days. Outcome now has
spend change, conversion change, net value (each as a range) and a verdict: confirmed /
inconclusive / contradicted. Measured: 43 confirmed, all truly positive. The "before" window
never crosses an earlier change to the same campaign. Rejected: reporting only net value
(coin-flip direction); longer mandatory waiting (slower learning) — kept as a later option.

## D10 — Over-plan spend is a fact, not an optimisation (2026-12-11)
Projected month > 115% of plan together with a spend jump beyond noise (or a budget increase on
record) is shown as broken, even if the extra spend may be earning; the card then says so and
offers "ask the client to approve the higher budget" as a refusal reason.
Rejected: requiring proof of waste (missed 3 of 4 real cases on mid accounts).

## D11 — Checkpoint B answered by the owner (2026-12-11)
Interface: layout A (ranked list + detail) with B's progress cue and end state, D's lifecycle
counts as one line, E's ordinal numbers. Recipes quote Google Ads menu names in English (the
team's interface language). After a decision the card stays in place with confirmation and undo.
Rejected: B (hides the overview from the expert), C (state table contradicts action cards),
D (lowest scores from designer and junior), E (scrolling, wrong-card risk); auto-advance.

## D12 — "Campaign over goal" proposes a bid target, not a budget cut (2026-12-11)
The PPC reviewer refused 4 of 6 budget-cut proposals: a cut keeps most of the waste and starves
automated bidding. New action: set the campaign's target (cost per result / return) to the goal,
after two checks in the recipe (results are recorded; search terms look relevant).
Rejected: fixed 30% budget cut; pausing (irreversible loss of learning, larger risk).

## D13 — "Worked" requires value, not just lower spend (2026-12-11)
The statistician showed 76% of harmful random budget cuts were "confirmed". Verdict is now:
confirmed only if the low end of the net-value range is above zero; contradicted if the high end
is below zero; otherwise "change made, effect not measurable yet". The before-rate is shrunk
toward the client's rate to counter regression to the mean; a placebo test guards it.

## D14 — Bid targets move one step at a time; brand and low-volume campaigns go to the lead (2026-12-11)
Round-2 PPC review refused 5 of 5 "set the target at the goal" proposals: a target 47–64% tighter
than reality stops delivery, and shops on "maximise conversions" have no target-return box.
Now: target = today's cost per result improved by 15% (never past the goal); at least 15 results in
the window; for shops the recipe first switches the strategy to conversion value; a campaign marked
"brand" in the media plan is never given a recipe — it is reported to the account lead.
The campaign's role comes from the plan (`Campaign.role`), never from its name: names are data.
Measured (6 seeds): decision value €3,089 → €2,419 a month, opportunity recall 49% → 39%; the
price of proposing only what a specialist would sign. Rejected: target at goal (refused);
budget cuts (refused in round 1); inferring "brand" from the campaign name (breaks hard rule 3).

## D15 — Searches that show buying intent are never proposed for blocking (2026-12-11)
A fixed word list (price, buy, order… EN and BG) routes such terms to "tell the account lead: the
page is the likelier problem". Rejected: blocking on statistics alone (refused by the reviewer).

## D16 — Outside text cannot end a quotation; the whole log is persisted and re-checked (2026-12-11)
Security round 2: names could break out of quotes inside recipe steps and the forwarded message;
a failed disk write left a decision applied in memory; stored events were loosely checked.
Now: quotes, brackets, links, invisible characters and identifier-like strings are neutralised at
the schema; every event goes to disk before it takes effect, through the desk itself; each stored
line is validated against a strict per-type schema on reload and set aside (with a visible
warning) if it fails; settings changes replay with their recorded author.

## D17 — The desk never undoes its own advice; one change per campaign at a time (2026-12-11)
Round-3 PPC review (88%): an overspend card reverted a raise the desk itself had proposed, and a
bid-target card sat on a campaign whose wasted search term was already flagged. Now the overspend
check skips campaigns raised on an approved proposal; raises are capped at 30% and must leave 5%
of the plan free; a campaign with a wasted-term proposal gets no bid-target proposal until that
is resolved. Tried 10% headroom: winner recall in the fixture fell to 25% because the synthetic
plan has exactly 10% slack; kept 5%. Rejected: letting both cards show (unmeasurable, refused).

## D18 — Tests assume real accounts are noisier than Poisson; a harsh simulator mode judges them (2026-12-11)
Two independent statisticians showed criterion 4 held only inside the stock simulator's comfort
zone (accounts 10% inside their goal, pure binomial noise): under plausible harsher conditions
quiet-account alarms were 1.7–2.6 per 20 account-months (limit 1). Changes:
- `--harsh` simulator mode: accounts exactly on goal, 4-week regimes, seasons, promotion weeks,
  uneven order values, diminishing returns on extra budget. Reproduced 1.8 per 20.
- Over-goal and budget-raise tests work on whole weeks with a dispersion estimate and a floor
  (`minWeeklyCv`), and must hold on two consecutive weekly windows; shops are tested on weekly
  sales value, not order count × client-wide order value.
- Overspend without a recorded budget change must persist two weeks.
- Opportunity proposals need the low end of their value range above zero (hard rule 4).
- Outage masks close when an alarm is fixed, withdrawn or refused (they used to stay open forever).
- Effects get a provisional reading at 14 days and a final one at 28; no double-counted noise.
Measured (6 seeds): harsh quiet 1.8 → 0.78 per 20; stock quiet 0.15 per 20; decision value €2,481
a month; recall broken 97%, opportunities 38%; value range covers truth 96%; 7 of 42 effects
"confirmed", all truly positive. Rejected: keeping Poisson tests with a stricter threshold (does
not fix the size distortion, which grows with account size); alpha-spending machinery (the
two-window rule is simpler to explain and test).
"Detectable" (scorecard criterion 3) is now defined as the second statistician proposed: a single
test at the check's own threshold over its longest window has ≥ 50% power at the true rates.

## D19 — Security round 3: a signed, bound, single-writer decision log (2026-12-11)
A third fresh security reviewer found two high findings: a line torn by a crash swallowed the
next decision, and the secret scrubber rewrote ordinary search terms ("ring bearer pillow").
Decided:
- Every log line carries a keyed signature chained to the line before it. The key lives in a
  separate folder (`~/.config/ppc-decision-desk`, `PPC_DESK_KEYS` overrides), never beside the log.
  A line that was edited, inserted or copied from another log fails the chain; it and everything
  after it is set aside, counted on screen, and never applied.
- A torn last line is skipped and the next write starts on a fresh line with a signed marker.
- The log records which set of accounts it belongs to and refuses to open for another set.
- One desk per log: a lock file with the process id; a second server gets a plain message.
- The log must be a regular private file outside any repository (folder and file both checked).
- Secret patterns need word boundaries. Search terms are never scrubbed for secrets: they are
  shown and typed back into Google Ads exactly, minus invisible characters and quote look-alikes.
- Every Unicode quote and bracket look-alike is removed or flattened before text reaches a recipe.
Rejected: a database with transactions (a second runtime dependency for one append-only file);
encrypting the log (the threat is silent edits, not reading — the file holds no client data
beyond names and amounts and already sits in a private folder); trusting file permissions alone.
Known limit, recorded: someone with access to both folders can forge a log. That person can
also change the code.

## D20 — Brand-campaign searches go to the account lead (2026-12-11)
The round-5 PPC reviewer refused a proposal to block a navigational search in the campaign for
the client's own name. Decided: in a campaign whose role in the plan is "brand", a search with
no results is handed to the account lead with a stated reason, unless it contains a word from a
short fixed list that plainly marks a non-buyer ("free", "jobs", "wiki" …, English and Bulgarian).
The list is code, reviewed like any rule; search text is matched against it, never executed.
Rejected: blocking as before (hides the client from existing customers); never proposing in
brand campaigns (leaves plain waste such as "jobs" untouched); guessing the brand name from
campaign names (text would then steer behaviour in an unbounded way).

## D21 — Month-end overspend, compound tracking faults, silence on small shops (2026-12-11)
- Overspend found when lowering the budget can recover under a quarter of the excess: the card
  says the month cannot be won back, tells the reader to inform the lead before the invoice, and
  frames the step as protecting next month. The step itself is unchanged.
- Tracking switched off AND the website's own counter silent: the card names both faults, the
  first step is a test order or enquiry, and the client message states only what is known.
- A shop with fewer than 10 orders in 12 weeks has no usable order value. The over-goal check
  used to skip it silently; it now states "too few results" (hard rule 4).
- Fire fixtures use 20 planted cases instead of 8, with a 65% floor: over 80 cases the weakest
  check handles 81%, and with 8 cases a 70% floor failed by chance in 2 of 10 seeds.
  Rejected: keeping 8 cases and lowering the floor further (hides a real regression).

## D22 — Round-7 PPC findings: brand words from the plan; cards know about each other (2026-12-11)
A fresh senior reviewer signed 38 of 42 and refused three negatives on searches containing the
client's name and one overspend card that ignored a counting outage in the same account.
Decided:
- `Client.brandTerms` (from the plan). A search in the own-name campaign, or any search containing
  a brand word, is never proposed for blocking: it goes to the account lead with a reason. The
  D20 exception for "plainly non-buyer" words is withdrawn — the reviewer refused exactly those.
  Without brand words in the plan the card itself stops the reader on the client's name.
- An overspend card for a client whose counting is broken says results cannot be read, gives no
  money estimate, requires the lead's confirmation, and is named on the tracking card as the one
  budget change allowed during the outage.
- The month-end figure on an overspend card is a projection (at the pace since the change) and is
  labelled as one; only the budget change is called a fact.
Cost, stated: every planted wasted search in the simulator that contains the brand word is now a
hand-off, so opportunity recall and decision value in replay fall. Precision ranks above both.
Rejected: guessing brand words from client or campaign names (unbounded text steering behaviour).

## D23 — Planning stage, first slice (2026-12-11)
- Goals come from a media plan table (`parsePlan`: one row per client; cells are data, amounts
  must be plain numbers, bad rows are reported by line and skipped).
- A goal can be entered or corrected in the desk (`goal_set` events in the signed log, numbers
  only, replayed on restart; the morning is recomputed with the new goal).
- With no goal the desk suggests a provisional one: what the account achieved over 12 weeks,
  labelled provisional, or "not enough data" under 10 results.
- Month forecast: spend and results as 90% ranges; tested to hold the real month end at least
  80% of the time on synthetic accounts.
Rejected: forecasting with a fitted seasonal model (too little history on small accounts to fit
honestly); free-text notes on goals (text would enter the log).

## D24 — Security round 4: allow-list for text, bound and roll-back-proof log, access token (2026-12-11)
A fourth fresh reviewer broke the scrubber (a quote inside an ID survived) and the quotation
(look-alike quotes not on the list), and found the log could be shortened unnoticed.
Decided:
- Text from outside is reduced to an allow-list (Latin, Cyrillic, Greek letters, digits, spaces,
  plain punctuation) BEFORE identifiers are looked for. No list of bad characters remains.
  Identifier patterns are broad and matched on a copy with look-alike letters folded.
- A search term is kept only if it survives unchanged and holds nothing identifier-shaped;
  otherwise its row is left out (it could be neither shown safely nor typed exactly).
- Duplicate or future-dated rows reject the snapshot; clicks and impressions are whole numbers.
- Log: every line's signature includes the account set; the key must be 64 hex characters in a
  folder other than the log's; the place the log last ended is kept beside the key, so a
  shortened or emptied log raises a warning; the lock is created exclusively.
- The local server requires a per-start token (cookie set by the printed link).
Rejected: extending the list of quote look-alikes again (third time it failed); showing names
as separate chips without cleaning (the clipboard message would still carry them).
Known limits, recorded: names in other scripts lose those characters; apostrophes are dropped
from names; one altered log line still distrusts every later line (reported, not recovered).

## D25 — Statistics round 4: one verdict on whole weeks; raises must pay at half efficiency (2026-12-11)
A fresh statistician measured that the desk said "worked" for a change that never happened in
10–11% of readings on large accounts (17–20% in the harsh world), that budget raises lose money
when extra clicks are half as efficient, and that the simulator was easier than the engine assumes.
Decided:
- Effect measurement uses whole weeks as observations (difference of weekly means, pooled
  between-week spread, Student t interval), never narrower than chance plus the usual
  week-to-week swing. A verdict is given once, at the final 28-day reading; the 14-day reading
  shows a range only. Placebo after the change: 0.9% confirmed (default world), 3.7% (harsh);
  a placebo test is in the suite with a 5% ceiling.
- A final "cannot tell" says roughly how many weeks an account of that size would need.
- A budget raise must pay even if the extra clicks are worth half of today's (was 70%). The
  assumption is printed on the card.
- The default simulator is harder: weekly conversion-rate variation 0.25 (was 0.15) and the worth
  of extra clicks drawn per campaign from 0.4–1.0, wider than the engine assumes.
- "Detectable" is the reviewer's definition: an oracle with the true rates would pass the tool's
  own evidence rule on its window with ≥ 80% probability.
Cost, stated: planted winners (45% better than goal) no longer qualify for a raise; opportunity
recall in replay fell from 38% to 22% and decision value from €2,481 to €2,335 a month.
Rejected: keeping the day bootstrap with a wider multiplier (does not fix dependence within a
week); two verdicts with a stricter level each (harder to explain than "one verdict, at the end").
Still open from this review: week tests assume independent weeks (size 3–6× nominal under
4-week regimes); tracking alarm has no over-dispersion; value ranges per kind are too narrow in
the harsh world (winner 25%, overspend 43%, term 56%); several exits give no stated reason;
small accounts are honest but nearly silent on opportunities.

## D26 — Checkpoint C answered by the owner (2026-12-11)
The owner reported a working local Google Ads MCP connection for an account under the agency's
manager account, with real data. Asked in Bulgarian as four option questions; answers:
- Where the desk runs with real data: **only on the owner's Mac**. Real data never enters this
  cloud session, the repository or any log here. The collector is written and tested here on
  invented rows; the owner runs it locally.
- Which accounts: **only accounts with spend in the last 30 days** (the owner's own wording).
- What is read: **the full set** — campaigns and budgets, daily figures, search terms, conversion
  actions, ad approval status, change history, GA4 key events. Read only.
- What is stored on the Mac, outside the repository: **decisions + daily totals** — the signed
  decision log and a copy of the last 120 days of daily totals. No credentials, no tokens.
Consequences decided here:
- The desk never holds credentials: it starts the owner's MCP server as a child process and asks
  it questions; the MCP server keeps its own login. The desk may call only tools named in a local
  allow-list, and only with read queries (statements that start with SELECT).
- Account numbers are never used as ids or shown: each account gets a local alias derived with
  the local signing key.
- Accounts not in euro are skipped with a visible note until currency handling exists.
- Everything about the live interface (tool names, argument shapes, field names) is unverified
  until the owner runs the probe on the Mac; nothing is reported as working before that.
Rejected: attaching the Mac to this session (faster debugging, but real data would be visible
to the session); pasting exports into the chat (client data in a transcript).

## D27 — Round-9 PPC findings: where the month ends after the step; the second witness is a level (2026-12-11)
A fresh senior reviewer signed 32 of 37 (86.5%, below the 90% target). All five refusals were on
overspend and "no results counted" cards. Decided:
- The saving of a budget step assumes the campaign returns to what it spent before the jump (a
  budget is a ceiling, not a forecast). The card states where the month ends after the step, how
  much is still over, and the daily amount that would land on the agreed budget; "too late" is
  said only when the agreed budget is already spent.
- The website counter is compared with what the ads alone should have brought. Below that level
  the card says counting is broken AND the site may have a problem, and starts with a site test.
- One wording on every card about budgets during a counting outage: do not judge or raise;
  returning to the agreed amount is allowed. The overspend card recognises a silent week from
  the data, not only from an open outage card.
Rejected: proposing the deeper cut that would land on plan (it can switch a campaign off; that
is the lead's decision and is offered as a number, not as the step).

## D28 — Client report draft and bounded learning (2026-12-11)
- Report draft: the last full calendar month against the goal and the month before. Figures come
  from `src/engine/report.ts` (sums over fetched rows, with period and formula); sentences are
  assembled from fixed wording in both languages. The comparison with the month before says
  "within normal variation" unless a rate test finds more than chance. The desk shows the draft
  with a copy button and never sends it.
- Learning (`src/engine/learn.ts`): five written rules, each moving one setting one fixed step,
  at most once in 28 days, through the same bounds check as a person's change, written to the
  signed log with the rule that fired. Safeguards can only tighten. A person can put any setting
  back to its default (logged). The Followed page shows what changed, why, and all settings.
Rejected: learning that loosens thresholds after approvals (approval is not evidence the effect
was real); free-text report sections written by a model (numbers must come from code); a
separate settings editor for arbitrary values (reset-to-default covers the need without a new
way to weaken a safeguard).
Not built, stated: campaign drafts for manual upload. The file format of Google Ads Editor could
not be checked from here, and a draft in an unverified format would be reported as working
without having been run.

## D29 — Security round 5: no brackets in names, identifiers found across any separators (2026-12-12)
A fresh reviewer (round 10) broke the report draft with a name that closed the brackets the
desk put around it, and passed account numbers through separators such as "(123) 456-7890".
Decided:
- Names keep no brackets of any kind and no digits other than ASCII; names in the report are in
  quotation marks a name cannot contain and are clipped to 60 characters.
- Identifiers are matched across any short run of separators; any 10 digits in a row is an
  account number; any long run mixing letters and digits is a token. Placeholders survive a
  second cleaning ("–removed–").
- What the owner may share (`live --shape`, `probe`) has its keys and texts sanitized.
- The real-data collector refuses tools named like writes and suspicious extra arguments,
  validates each account alone, clamps negative or absurd values, decodes the stream as text and
  stops the MCP server on the first timeout. accounts.csv cells are cleaned and formula-safe.
- The store enforces owner and mode on private folders and the key, never writes through a
  link, keeps one state file per data folder, and repeats a shortened-log warning on every start
  until a person runs with `--accept-shortened-log`.
Rejected: listing more separator characters (the third time a list failed); dropping
punctuation from names altogether (names would lose meaning, e.g. "Shop.bg - Brand").
Known limits: the access cookie is sent to every local port (browser rule); learning rule 3 is
global, not per client.

## D30 — Statistics round 5: honest month comparison, near-misses only when real, a stricter shop test (2026-12-12)
A fresh statistician measured that the report's "better/worse than last month" was false 8–45%
of the time when nothing changed, that "why nothing is proposed" cast doubt on healthy campaigns
(36 of 60 listed near-misses were better than goal), and that the shop test proposed from noise
on small shops (4 of 10 harsh seeds). Decided:
- Month comparison on whole weeks (sales value per euro for shops, results per euro otherwise),
  spread floored by chance plus the usual week-to-week swing, two-sided Student t at 5%, and no
  comparison until the last month's late results have arrived. Measured false claims: 0% in the
  default world, 0.6–1.7% in the harsh one.
- A near-miss is listed only when the campaign's own figure is past the line it is judged against.
- The shop value test compares with Student's t and never takes a week's spread below a
  compound-Poisson floor (orders a week × E[order value²], order-value spread from all the
  client's days). Small harsh seeds: no opportunity proposal without a planted cause.
Cost, stated: decision value in replay €2,305 → €2,137 a month; opportunity recall 22% → 18%.
Rejected: a stricter p-value on the old test (does not fix the skew of order values).
Still open: placebo for large harsh accounts, forecast in the harsh world, value ranges per kind
in the harsh world, budget raises below ~45% efficiency, measurement power, ROAS ranges in the
client status, and the shared formulas between simulator and engine.

## D31 — Round-11 PPC refusals: cautious month-end, no restoring removed actions, template texts per campaign (2026-12-12)
Precision fell to 54% (20/37), mostly from wording added in rounds 9–10. Decided:
- The month-end after a budget step is a range: from "back to its earlier spend" to "spends its
  whole restored daily budget". "Over the agreed budget" is judged on the higher figure, with no
  tolerance.
- A removed conversion action is never brought back by the junior. The lead checks whether a
  newer action replaced it and, if not, has it re-created with the website person.
- Texts that depend on the campaign (own-name note) or on dates (the comparison window) are
  filled from facts, never from a fixed template.
- No "this month" projection in the first three days of a month unless a budget change is on record.
- The website counter is called "below what the ads alone bring" only when a 1% test supports it.
Also from this round: the effect measurement adds a between-period drift term (placebo, large
harsh accounts: 3.7% → 1.6%); the forecast adds month-to-month drift (results coverage, large
harsh accounts: 72–87% → 93%); search-term value ranges widen by the client's demand swing; the
client status allows for weekly swings and order-value spread; the first budget raise is 15%.
Rejected: a tolerance band around the agreed budget (a reviewer read 1–2% over as a false "fixed").

## D32 — Round-12 findings: a removal in the account is the lead's matter; bid targets need a senior's checks (2026-12-12)
Precision recovered to 89.2% (33/37). Decided:
- When the account itself shows the primary conversion action removed, the card does not send a
  website message: the junior reads Change history, tells the lead, and presses "I will do this";
  the client message waits for the lead.
- A bid-target card first checks for a shared (portfolio) strategy, "Limited by budget" and
  whether the client knowingly accepts the higher cost; it has a default when the lead is away.
- Expected gains are rows in the evidence table with their formula.
- A budget fix is looked at again within three days.
- Names are no longer cut at 60 characters in steps or messages (160).
Rejected: removing the bid-target card altogether (it is the only lever for an over-goal
campaign; the checks make it safe to sign).

## D33 — Security round 6: key in a header, read tools only, broader identifier shapes (2026-12-12)
- The access key moves from a cookie (sent by browsers to every program on localhost) to the
  printed link's fragment (#k=…), kept in that tab and sent as a header on every /api request.
  The interface files themselves are public; no data is served without the key.
- The real-data collector accepts only a tool whose name says it reads (search, query, GAQL,
  report) and nothing about changing, only known extra arguments, and checks their values.
- Identifier detection: GTM and GA4 ids with no digit, ten digits across any run of separators,
  AW ids with their conversion label, and javascript:/data: links.
- Everything the owner may share (`probe`, `live --shape`) and every collector error passes the
  fixed descriptions; numbers in tool schemas are replaced by their type.
- One account that would push the totals over a limit is left out with a reason; search terms are
  merged on the form that will be kept.
Rejected: keeping the cookie with a per-port name (still sent to other ports); a deny-list of write
verbs alone (the reviewer found names it missed).

## D34 — Round-12 open findings: an early watch line for silent small accounts; broken items ranked by stake (2026-12-12)
- P12-2 (HIGH): on small accounts a stopped counter became a card only after a median 28 days, because
  certainty needs many silent days. A silence whose chance is below 1% (the same level as `maxP`) but
  not yet strong enough for a card now shows a **watch line** — a chip on Clients and a box on the
  client page — with a ten-minute test (one test enquiry, checked the next day in Goals → Summary).
  It is not a card, uses none of the 10 places a day and never counts as a decision. Measured
  (6 seeds, small accounts): first sign after a median 16 days instead of 28; on healthy accounts
  0.55 watch lines per 20 account-months. Rejected: 5% (first sign after 9 days but 4.2 watch lines
  per 20 quiet account-months — teaches people to ignore it); 0.3% (23 days, little gain); a card at a
  looser level (would break the false-alarm limit and rule 4).
- P12-7: broken items are ordered by the money at stake per month while they last (spend made
  blind, results an ad no longer brings, money over the plan) instead of by id.
- P12-8: a broken item that returns after an earlier fix says so with the earlier date and asks the
  junior to tell the lead it is a repeat.
- J12-8: a client heading ≥15% over the plan with no budget card gets a note on its page: tell the lead
  with the two figures; change nothing yourself.
- D12-M1: arrow keys move on from the decision buttons where focus lands after a decision.

## D35 — Round 13: site counter weighted by arrival; cleaning never joins parts of an identifier; numeric address only (2026-12-15)
- Tracking: Google Analytics results in the silent days now count by the share of Ads results that has
  normally arrived for a day that old (the same curve as the Ads route), not by a flat half. Measured
  (4 seeds): small accounts get the card after a median 17 days instead of 27; first sign 14 days;
  false alarms on quiet harsh accounts unchanged (0.69 per 20). Rejected: a looser threshold for the
  site route alone (no gain measured — the halving, not the threshold, was the cause).
- Cleaning: a removed character leaves a space instead of nothing, so an identifier can never be
  assembled by deletion; a GA4 id without any separator is matched; if the text with the removed
  characters simply deleted holds more identifiers than the cleaned text lost, the whole text becomes
  "–removed–". Known cost: product names shaped like "Glasses2025" (G + 10 letters/digits) are hidden.
- The start link and the only accepted Host are 127.0.0.1, never "localhost" (which a Mac may send to ::1).
- Watch lines are counted only as early signs (before the card) and are hidden while a counting card
  is open for the client; the round-12 test claimed an order that the replay did not guarantee.

## D36 — Round-13 junior and designer: branches instead of long lists; undo and read date always visible (2026-12-15)
- Steps that depend on what the junior sees are written as exclusive branches ("do only the ONE that
  matches") with one shared ending and one button; no step after "your part is done".
- How to undo and when the effect is read (rule 5) moved out of "More" into every card body.
- The watch chip is renamed "Counting? Check" / "Броенето? Провери" so it cannot be mixed up with
  the "Watching" status. Rejected: keeping the name and relying on the legend (the junior and the
  designer both confused them).
- The broken mark on Clients stays until the fix is seen in the account, not only while the card is open.
- A target card never asks the junior to switch bid strategy; a different strategy stops the card.
- New refusal reason "The client knowingly accepts this cost".

## D37 — Search terms must be clearly worse than 0.6× the usual rate, not 0.7× (2026-12-15)
Measured (6 seeds): harmful proposals in the harsh world 1 → 0; harsh value-range coverage 84% → 93%
(target 85–95%); decision value 2,138 → 2,071 (−3%) default and 1,580 → 1,525 (−3.5%) harsh. The setting
stays inside its written bounds (0.3–0.7) and may only be tightened by learning. Rejected: 0.5 (no further
gain in harm or coverage, −9.5% value in harsh); keeping 0.7 (breaks "harmful = 0").

## D38 — Round-14 junior and designer (2026-12-15)
- Over-plan is always surfaced with figures when no budget card exists; an overspent month is said in
  money, never as a per-day pace of €0. A budget fix is judged as its card says (daily spend back
  within the new budget), not in money.
- After a decision the banner offers "Next decision →" next to "Undo my decision".
- One campaign with near-misses in both directions gets one line saying the numbers point both ways.

## D39 — Round 15: fail closed by content; single-key decisions off by default; one status per client (2026-12-15)
- The cleaner's fail-closed check compares what was removed: every identifier found in the text with the
  removed characters deleted must be absent (by its letters and digits) from the output. Rejected:
  counting markers (one removal could stand in for another — S15-2); stripping all spaces before
  checking (would remove ordinary names such as "Summer Sale 2026 - 20% off").
- A budget change is recorded only when both amounts are known and positive; a raise "from €0" is never
  read from missing data (S15-3).
- Single-letter shortcuts, including the decision keys, are off until someone switches them on; arrow
  keys always work. Rejected: Shift+letter for decisions (harder to discover, and still one chord).
- The Clients status and the client page show the same status; overspend is shown in the month column,
  not as "Something is broken".

## D40 — GA4 for real accounts through its own local MCP server, optional (2026-12-15)
The owner will connect real data through local MCP servers (reminder of 2026-12-15). GA4 is read the
same way as Google Ads: the desk starts the owner's GA4 MCP server, may call only one tool whose name
says it reads a report, and asks only for daily sessions and key events per property. Properties are
mapped by account alias in `collector.json`, which stays on the owner's computer. A GA4 failure is a
failed GA4 source for that client only; the Google Ads checks still run, with one witness. Rejected:
reading GA4 through the Ads server (it does not expose GA4); a GA4 Data API client in the desk (it
would need credentials in the desk, against rule 1); asking for more GA4 metrics (not needed by any check).
Verified: tests with a stand-in GA4 server (malformed and negative rows left out; property numbers
and error text never reach the snapshot), and `npm run live` end to end against the stand-in Ads server.

## D41 — Round 16: broken items escalate the same day; old budget steps expire with their month (2026-12-15)
- On broken cards the fallback when the lead cannot be reached is the team lead the same day, never
  "ask me again in a week" (a rejected ad or an overspend keeps costing while it waits).
- A budget step approved in a month that has ended is not to be made later; the desk says so.
- One rule for the counting test: a form enquiry the junior sends; a test order only with the lead.
- Steps of a decided card are folded; how to undo and when it is read stay visible.

## D42 — Hand-overs are structured fields, never parsed out of prose (2026-12-15)
The round-16 change split the "Send to" sentence at its first parenthesis; on counting cards the condition
came first and the recipient was lost (round-17 designer, HIGH). A hand-over now has separate fields: who,
on which condition, how to reach them, what to do after sending (shown only while the item is open), and
the message. A test checks on replayed cards that the recipient stands alone. Rejected: a smarter split
(any prose rule breaks on the next wording change).

## D43 — Explained terms are found in the forms a sentence needs (2026-12-15)
Three junior rounds in a row each found one "unexplained" term that was in the glossary, but in another
form (BG definite article, plural). Matching now allows Bulgarian definite and plural endings and English
plurals, whole words only, and a test checks every glossary term finds itself in both languages.
Rejected: adding each inflected form as its own glossary entry (it would never end).

## D44 — The counting test checks the tag, not the conversion count; approved steps stay open (2026-12-15)
- A test enquiry sent by the junior comes without an ad click, so Google Ads never reports it under
  Conversions even when tracking works. The test now uses Tag Assistant (read-only) to see whether the
  Google Ads conversion tag fires on the thank-you page, and the result is reported to the lead.
  Rejected: "check Conversions the next day" (always negative: a false alarm by design).
- While the change is not yet seen in the account, the steps stay open with a "still to do" note;
  they fold only once the change is seen, measured, refused or postponed. The round-16 folding could
  make a junior believe the work was done (round-19 designer, HIGH).
- Today shows how many clients need a message to the lead without a card.

## D45 — Counting cards never close on a word alone, and never ask for a purchase (2026-12-15)
- "The removal was planned" closes the card only when Summary shows the newer action as Primary with
  conversions after the removal date; never while the website's own counter is silent too.
- No real purchase for a shop: checkout up to the payment step; any test purchase is the lead's, with the client.
- A test enquiry is sent by typing the address (no paid click) and passes when the client confirms receipt.
- The conversion action's Source is read first: a GA4 import goes to the lead, not to the website person.
Rejected: keeping the shop test order "with the lead's consent" (still real money and fake revenue).

## D46 — Campaign drafts deferred by the owner (2026-12-15)
The owner chose "without the drafts for now". Campaign drafts for manual upload are out of this phase;
the stopping rule is judged without them and the final summary lists them as not built.

## D47 — A browser check for what a junior must see on every card (2026-12-15)
A comment written mid-expression in round 20 hid the steps on every card; 116 unit tests and 20 browser
checks stayed green. Every open and every decided card must now show at least one numbered step in a
browser check, which was run against the broken commit and fails there. Lesson recorded: interface code
changes are verified in the browser, not only by the type checker and unit tests.
Also: broken cards can be refused only as "Already handled another way" (budget: also "client approved").

## D48 — Budget outcomes stated as a range; focus after a decision moves forward (2026-12-15)
Round 22 senior PPC (HIGH): budget cards called the upper bound (the restored cap spent in full) the
probable result. A card now says "will be over" only when even the low end (this campaign at its recent
pace) is over the plan; otherwise lead and client messages give the range. Rejected: showing only the
midpoint (hides that the overspend may not happen); keeping the upper bound with a caveat (the reviewer
read it as the claim).
Designer: after a decision, focus moves to "Next decision", not to Undo, so a double Enter cannot undo.
Rejected: focus on the status text (one more Tab to move on); a confirmation on Undo (slows the expert).
Quoted menu and button names are never marked as glossary terms (they must match the screen).

## D49 — Uncertain good results get their own state; expired budget steps close themselves (2026-12-15)
Round 23 junior: "Meets the goal" was shown when the result was better than the goal but its range crossed
it, while the mirror case was "Worse, not yet certain". A fifth state "Better, not yet certain" now covers
it. Rejected: a range note inside the green label (still reads as certain at a glance).
A budget step taken on but never seen in the account now closes on its own ("No longer needed") on the first
morning of the next month; the junior was told to record a false reason to clear it. Only budget steps
close this way: a broken fix never closes without being seen or measured. Rejected: a new refusal reason
"month ended" (still asks the junior to act on something that needs nothing).
Designer: one decision at a time (buttons locked while saving), and focus never lands on Undo after a
decision, also after the last one. Both proven by a browser check that fails on the previous commit.
Budget cards say "near the budget" only when the upper figure is within 5% of the plan (senior PPC).

## D50 — A website count within noise says nothing about the website (2026-12-15)
Round 24 senior PPC: when Google Analytics showed slightly fewer orders than the ads alone would bring,
the card suggested the website "may also be working worse" while the client was told the counting had
stopped. The site counter is now judged with the same test as everything else: within noise it is said
to be within noise, and the client message names the counting; only a count clearly below even the
cautious expectation makes the client message name both possible causes. Rejected: always hedging the
client message (it would blur the cases where the cause is clear).
Designer: a failed Undo is shown beside Undo and keeps focus there; after any Undo focus goes to the
headline, never to a decision button. Spending over budget has its own label instead of "Broken".

## D51 — An all-visitor count below the ads-only expectation names no cause (2026-12-15)
Round 24's senior PPC objected that a site count within noise was read as a website problem; round 25's
objected that the same count, which includes every visitor, being below what the ads alone should bring
cannot point to Google Ads counting either. Both are right: the all-visitor count should be above the
ads-only expectation, so when it is below, the cause is unknown. The card now names no cause, makes the
checkout/form test and the client's own count come first, and the client message says "counting or
checkout/form, not yet known". Only when the site count is at or above the expectation does the card say
Google Ads counting broke. Rejected: a statistical test on the difference alone (it answers the wrong
question: the comparison is between an all-channel count and an ads-only floor).
Designer: refusing with the keyboard now needs Tab to a reason (a double Enter recorded a refusal).
The expert's keyboard morning grows from 6 to 7 key presses; accepted for safety.

## D52 — A measured budget step does not cover the rest of its month (2026-12-15)
Round 26 junior: a client whose budget step was measured as working early in the month, and whose spend
rose over the plan again, got no "tell the account lead" line, while another over-plan client did.
Only a budget step still in motion (open, said "I will do this", change seen, postponed, refused) now
covers the month; measured or closed steps do not. Rejected: a second budget card in the same month
(the engine's attention budget prefers one card per client per month; the message line is enough).
A save that hangs is given up after 10 seconds and shown as "Not saved", so the desk never stays locked.

## D53 — After a timeout the desk reads back the store instead of guessing (2026-12-15)
Round 27 designer: the round-26 timeout said "Not saved" for a save that may have reached the store, and
did not cover a body that hangs or the first load. A request now gives up after 10 seconds over the whole
answer; for a decision the desk then reads the stored state and reports exactly that (saved / not saved /
not known). Rejected: an idempotency key per decision (needs a store change and still cannot tell the
user what happened); a longer timeout (moves the problem).
Lesson: the timeout was a fix for a round-26 medium that created two highs. Changes to how saving works
are now covered by a browser check that simulates the failure, before they are shown to a reviewer.

## D54 — Pressing again is safe because an item takes only one decision (2026-12-15)
Round 28 designer: a save can land after the page gave up, so "not saved, try again" could be false and
invite a second decision. The store already accepts a decision only for an item that still waits; a test
now proves that a repeated or different decision is refused and the log does not grow. After any failure
the page reads back the stored state; when the decision is not there, it says pressing again is safe.
Rejected: a client-generated request id (the state check already gives the same guarantee without a
second mechanism to keep in step).
Senior PPC: the target-change card now describes the reading the measure really makes (learning week
skipped, read twice) and promises a next step only after a reading that worked and fresh data still clearly
above the goal.

## D55 — Each press carries an id; a slow answer is resent once (2026-12-15)
Third round of high findings on saving (D53, D54): a read-back after a timeout can race a request that
lands later. The page now gives each press a random id and, on a slow answer, sends the same press once
more; the desk applies an id once and answers the repeat as saved. Two slow answers make no definite
claim. Rejected: polling the store (still a race); longer timeouts (move the problem).
Junior round 29 was clean. To keep the stopping rule reachable, junior-facing texts change in round 29 only
where a reviewer found something that could mislead (BG heading, #8, #31).

## D56 — Reviewer variance on the junior criterion (2026-12-15)
The junior reviewer is a fresh instance each round. In rounds 29 and 30 the same screens produced 0 and 1
unsure screens; round 30's findings were mostly in text unchanged since rounds 22–26 that earlier juniors
passed. The criterion stays as written (two clean rounds in a row); this note records that a clean pair
depends partly on reviewer variance, so fixes keep to what a reviewer showed could mislead.

## D57 — The owner stops the junior reviews (2026-12-15)
The owner asked to stop the junior reviews. Evidence at that point, rounds 22–30: 5 of 5 tasks unaided in
every round; 0 unexplained terms in 8 of 9 rounds (1 in round 30); unsure screens per round 0, 1, 1, 1, 1,
1, 2, 1, 0, 1 — varying between fresh reviewer instances on nearly unchanged screens (D56). The junior
part of the stopping rule is closed by the owner's decision rather than by two clean rounds in a row.
The open junior findings (long step 1 on counting cards, ready text for no-card messages) stay listed in
docs/review/ROUND30-FINDINGS.md. Rejected: continuing until two clean rounds (cost per round with no
trend left to improve).

## D58 — Final round and stop (2026-12-15)
The owner chose a final round with the designer and the senior PPC, then the final documents. The round
found and fixed a restart bug in stored decisions (D31-1). Work stops here with the stopping rule not
formally met; what is open is listed in SCORECARD.md and docs/SUMMARY.bg.md.

## D59 — One saving path instead of patches (2026-12-16)
Designer rounds 27–39 each found one or two high findings in saving (slow answers, Back, double or missing
announcements), most in my previous round's fix. The owner chose to simplify. Decisions, goals and
settings now share runSave() and report(): one save at a time, the same request resent once after a slow
answer, a read-back after any failure, one spoken result through the live region (no alert roles), and a
page notice without moving focus when the person has left the page. Removed: the 10-second re-check,
per-type error fields, alert bookkeeping. Rejected: continuing to patch each case.

## D60 — The owner stops the designer reviews after round 43 (2026-12-16)
After saving was simplified (D59), designer rounds 40–43 found 0, 2, 1 and 2 high findings, each a rarer
edge case than the last (a desk restart during a save, a failed recompute after a stored goal, a start
key pasted into the same tab); every round's high and medium findings were fixed, most with a test or a
browser check that fails on the previous code. The owner chose to stop here. The round-43 fixes are not
re-judged by a fresh reviewer.

## D61 — The collector adapted to the owner's Claude Desktop extension; first run on real accounts (2026-12-16)
Checkpoint C (D26) said the live interface was unverified until the owner's first local run. That run used the
Claude Desktop extension "Google Ads · GA4 · Tag Manager (local)" (26 tools: 3 Google Ads, 10 GA4, 13 Tag
Manager, of which 3 write: `gtm_create_workspace`, `gtm_save_entity`, `gtm_delete_entity`). No values from the
accounts are recorded here.
What changed in the collector:
- **A fixed read allow-list in code** (`READ_TOOLS`). A configuration can only choose from it; each connection
  gets exactly the tools its configuration needs; the MCP client refuses any other name before sending. Tests
  call every one of the extension's other tools, including the three that write, and prove none reached the
  server. The name-based refusal and the SELECT-only guard stay as second lines.
- **Ads through `search_search`** (structured mode: resource, fields, conditions, orderings, limit). Answers
  come as flat `resource.field` keys with numeric ids; the existing readers already handled them.
- **`managerId: "auto"`**: the one manager account among the accessible ones, found with
  `customers_list_accessible_customers`. Rejected: writing the manager number into collector.json (it is one
  of the extension's own settings, which the owner asked never to store elsewhere); reading all accessible
  accounts (would reach accounts outside the agency's manager account).
- **GA4 `autoLink`**: each account's property from the property's own Google Ads link (only `customer_id` is
  read; the link's creator email is dropped). A property named in collector.json wins; several linked
  properties are never guessed between; every read account gets a GA4 line saying what happened. Rejected:
  a one-time mapping written to collector.json (goes stale silently); picking the property with most sessions
  (a guess).
- **`scripts/claude-extension.mjs`** starts the extension's server from its manifest and saved settings,
  without printing them, with Tag Manager editing always off and a forced sign-in never asked for. Rejected:
  copying the settings into the shell environment (values would sit in shell history and other programs).
- **Change history**: `CONVERSION_ACTION` is not a `change_event` resource type; the real API refused the
  whole question, so no account had change history. Removed from the filter. Consequence, open: the desk
  cannot see from the account when a conversion action was switched off (`removedOn`, and the change check
  after "fix tracking"); the measured result (a result counted again) still closes such a card.
- **Probe** shows tool names as they are (11 of 26 were scrubbed as if they were identifiers).
- **Launcher bug** found on the first real start: without `--base` the extension id was skipped. Test added.
- **Shop or lead** is read from sales value in the last 30 days, not equal to the number of results
  (Google's default value of 1 per result). Rejected: any value in 120 days (one real account had value only
  months ago, another only the default of 1 per result; both got a meaningless ROAS goal).

## D62 — Two engine changes from the first real run, approved by the owner (2026-12-16)
The owner chose "collector and engine" (option b) at gate 3, under hard rule 6.
- **A provisional goal is always a valid goal.** A shop whose value over 12 weeks gives a ratio that rounds
  to 0 got ROAS 0, which the goal schema refuses: the engine stopped. Such a shop now gets a cost-per-result
  goal. Rejected: no goal at all (the account has enough results to judge by cost per result).
- **New broken check `tracking_missing`**: the ads cost at least `minMonthlyValue` a month, no conversion
  action is both enabled and Primary, and nothing was counted in 12 weeks. A fact read from the account, so no
  p-value and no money estimate; the card asks the junior to read the conversion list and pass it to the
  account lead, who decides with the client what counts as a result. It holds back performance proposals for
  that client, like "counting stopped". "Counting stopped" could not see this: there was never a last counted
  day. Not planted in the simulator yet, so recall for it is not measured; its quiet-account behaviour is
  (simulated clients always have an enabled primary action). Rejected: reusing the "stopped" card with a flag
  (its title, headline and steps all assume results used to be counted).
Open: the senior PPC and designer reviewers have not judged the new card; it is not in the browser checks.
