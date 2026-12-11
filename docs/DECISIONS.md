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
